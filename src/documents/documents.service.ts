import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PrismaService } from '../database/prisma.service.js';
import { detectMimeType } from './file-type.js';
import { CategoriesService } from '../categories/categories.service.js';

export interface UploadedDocument {
  originalname: string;
  size: number;
  buffer: Buffer;
}

// Le chemin de stockage et le propriétaire ne sont jamais exposés.
const PUBLIC_FIELDS = {
  id: true,
  originalName: true,
  mimeType: true,
  size: true,
  status: true,
  proposedCategory: { select: { code: true, name: true } },
  confirmedCategory: { select: { code: true, name: true } },
  createdAt: true,
} as const;

/** La catégorie confirmée par l'utilisateur l'emporte sur la proposition. */
function withCategory<
  T extends { proposedCategory: unknown; confirmedCategory: unknown },
>(document: T) {
  return {
    ...document,
    category: document.confirmedCategory ?? document.proposedCategory,
  };
}

@Injectable()
export class DocumentsService {
  private readonly storageDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    config: ConfigService,
  ) {
    this.storageDir = resolve(config.getOrThrow<string>('STORAGE_DIR'));
  }

  /** @throws UnsupportedMediaTypeException si le contenu n'est pas accepté. */
  async create(ownerId: string, file: UploadedDocument) {
    const mimeType = detectMimeType(file.buffer);
    if (!mimeType) {
      throw new UnsupportedMediaTypeException(
        'Formats acceptés : PDF, PNG, JPEG',
      );
    }

    // Nom généré : celui du client ne sert jamais de chemin.
    const storageKey = randomUUID();
    const path = join(this.storageDir, storageKey);
    await mkdir(this.storageDir, { recursive: true });
    await writeFile(path, file.buffer, { flag: 'wx' });

    try {
      const document = await this.prisma.document.create({
        data: {
          originalName: file.originalname.slice(0, 255),
          mimeType,
          size: file.size,
          storageKey,
          ownerId,
        },
        select: PUBLIC_FIELDS,
      });
      return withCategory(document);
    } catch (error) {
      // Évite un fichier orphelin si l'enregistrement échoue.
      await rm(path, { force: true });
      throw error;
    }
  }

  async findAll(ownerId: string) {
    const documents = await this.prisma.document.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: PUBLIC_FIELDS,
    });
    return documents.map(withCategory);
  }

  /**
   * Enregistre la catégorie choisie par l'utilisateur ; la proposition reste.
   *
   * @throws ConflictException si le document n'a pas encore été lu.
   */
  async confirmCategory(ownerId: string, id: string, code: string) {
    await this.assertRead(ownerId, id);
    const { id: confirmedCategoryId } = await this.categories.findByCode(code);
    const document = await this.prisma.document.update({
      where: { id },
      data: { confirmedCategoryId },
      select: PUBLIC_FIELDS,
    });
    return withCategory(document);
  }

  /** Reclasse à partir du texte déjà lu, sans relancer l'OCR. */
  async reclassify(ownerId: string, id: string) {
    await this.assertRead(ownerId, id);
    const pages = await this.prisma.documentPage.findMany({
      where: { documentId: id },
      orderBy: { pageNumber: 'asc' },
    });
    const { categoryId, keywords } = await this.categories.classify(
      pages.map((page) => page.text).join('\n'),
    );
    const document = await this.prisma.document.update({
      where: { id },
      data: { proposedCategoryId: categoryId, proposedKeywords: keywords },
      select: PUBLIC_FIELDS,
    });
    return withCategory(document);
  }

  private async assertRead(ownerId: string, id: string): Promise<void> {
    const { status } = await this.findOne(ownerId, id);
    if (status !== 'completed') {
      throw new ConflictException("Le document n'a pas encore été lu");
    }
  }

  /** Texte lu, page par page. */
  async findResult(ownerId: string, id: string) {
    const result = await this.prisma.document.findFirst({
      where: { id, ownerId },
      select: {
        id: true,
        status: true,
        failureReason: true,
        proposedCategory: { select: { code: true, name: true } },
        proposedKeywords: true,
        confirmedCategory: { select: { code: true, name: true } },
        pages: {
          orderBy: { pageNumber: 'asc' },
          select: { pageNumber: true, method: true, engine: true, text: true },
        },
      },
    });
    if (!result) throw new NotFoundException('Document introuvable');
    return withCategory(result);
  }

  /** @throws NotFoundException aussi pour le document d'un autre utilisateur. */
  async findOne(ownerId: string, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, ownerId },
      select: PUBLIC_FIELDS,
    });
    if (!document) throw new NotFoundException('Document introuvable');
    return withCategory(document);
  }
}
