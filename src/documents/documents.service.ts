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
import type { DocumentType } from '../generated/prisma/enums.js';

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
  proposedType: true,
  confirmedType: true,
  createdAt: true,
} as const;

@Injectable()
export class DocumentsService {
  private readonly storageDir: string;

  constructor(
    private readonly prisma: PrismaService,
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
      return await this.prisma.document.create({
        data: {
          originalName: file.originalname.slice(0, 255),
          mimeType,
          size: file.size,
          storageKey,
          ownerId,
        },
        select: PUBLIC_FIELDS,
      });
    } catch (error) {
      // Évite un fichier orphelin si l'enregistrement échoue.
      await rm(path, { force: true });
      throw error;
    }
  }

  findAll(ownerId: string) {
    return this.prisma.document.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: PUBLIC_FIELDS,
    });
  }

  /**
   * Enregistre la catégorie choisie par l'utilisateur ; la proposition reste.
   *
   * @throws ConflictException si le document n'a pas encore été lu.
   */
  async confirmType(ownerId: string, id: string, type: DocumentType) {
    const { status } = await this.findOne(ownerId, id);
    if (status !== 'completed') {
      throw new ConflictException("Le document n'a pas encore été lu");
    }
    return this.prisma.document.update({
      where: { id },
      data: { confirmedType: type },
      select: PUBLIC_FIELDS,
    });
  }

  /** Texte lu, page par page. */
  async findResult(ownerId: string, id: string) {
    const result = await this.prisma.document.findFirst({
      where: { id, ownerId },
      select: {
        id: true,
        status: true,
        failureReason: true,
        proposedType: true,
        proposedKeywords: true,
        confirmedType: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          select: { pageNumber: true, method: true, engine: true, text: true },
        },
      },
    });
    if (!result) throw new NotFoundException('Document introuvable');
    return result;
  }

  /** @throws NotFoundException aussi pour le document d'un autre utilisateur. */
  async findOne(ownerId: string, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, ownerId },
      select: PUBLIC_FIELDS,
    });
    if (!document) throw new NotFoundException('Document introuvable');
    return document;
  }
}
