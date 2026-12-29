import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PgBoss } from 'pg-boss';
import { PrismaService } from '../database/prisma.service.js';
import { TextExtractionService } from '../ocr/text-extraction.service.js';
import { CategoriesService } from '../categories/categories.service.js';

const QUEUE = 'document-processing';

/**
 * File de traitement. Suppose une seule instance de l'API : au démarrage, tout
 * traitement resté « processing » est considéré comme interrompu.
 */
@Injectable()
export class ProcessingService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(ProcessingService.name);
  private readonly boss: PgBoss;
  private readonly storageDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly extraction: TextExtractionService,
    private readonly categories: CategoriesService,
    config: ConfigService,
  ) {
    this.boss = new PgBoss(config.getOrThrow<string>('DATABASE_URL'));
    this.boss.on('error', (error) => this.logger.error(error.message));
    this.storageDir = resolve(config.getOrThrow<string>('STORAGE_DIR'));
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.prisma.document.updateMany({
      where: { status: 'processing' },
      data: { status: 'failed', failureReason: 'Traitement interrompu' },
    });
    await this.boss.start();
    // Pas de relance automatique : l'utilisateur relance un traitement en échec.
    await this.boss.createQueue(QUEUE, { retryLimit: 0 });
    await this.boss.work<{ documentId: string }>(QUEUE, async ([job]) => {
      await this.process(job.data.documentId);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.boss.stop();
  }

  /**
   * Met un document en file.
   *
   * @throws NotFoundException si le document n'appartient pas à l'utilisateur.
   * @throws ConflictException s'il est déjà en cours ou déjà traité.
   */
  async enqueue(ownerId: string, id: string) {
    // Mise à jour conditionnelle : deux demandes simultanées ne créent qu'un job.
    const { count } = await this.prisma.document.updateMany({
      where: { id, ownerId, status: { in: ['uploaded', 'failed'] } },
      data: { status: 'queued', failureReason: null },
    });
    if (count === 0) {
      const exists = await this.prisma.document.count({
        where: { id, ownerId },
      });
      if (!exists) throw new NotFoundException('Document introuvable');
      throw new ConflictException('Document déjà en cours ou déjà traité');
    }

    try {
      await this.boss.send(QUEUE, { documentId: id });
    } catch (error) {
      await this.fail(id, 'Mise en file impossible');
      throw error;
    }
    return { id, status: 'queued' };
  }

  private async process(id: string): Promise<void> {
    const { count } = await this.prisma.document.updateMany({
      where: { id, status: 'queued' },
      data: { status: 'processing' },
    });
    if (count === 0) return;

    try {
      const document = await this.prisma.document.findUniqueOrThrow({
        where: { id },
      });
      const content = await readFile(
        join(this.storageDir, document.storageKey),
      );
      const pages = await this.extraction.extract(content, document.mimeType);

      const { categoryId, keywords } = await this.categories.classify(
        pages.map((page) => page.text).join('\n'),
      );

      await this.prisma.$transaction([
        this.prisma.documentPage.createMany({
          data: pages.map((page) => ({ ...page, documentId: id })),
        }),
        this.prisma.document.update({
          where: { id },
          data: {
            status: 'completed',
            proposedCategoryId: categoryId,
            proposedKeywords: keywords,
          },
        }),
      ]);
    } catch (error) {
      // Seul le message technique est journalisé, jamais le texte du document.
      this.logger.error(
        `Document ${id} : ${error instanceof Error ? error.message : String(error)}`,
      );
      await this.fail(id, 'Lecture du document impossible');
    }
  }

  private async fail(id: string, failureReason: string): Promise<void> {
    await this.prisma.document.update({
      where: { id },
      data: { status: 'failed', failureReason },
    });
  }
}
