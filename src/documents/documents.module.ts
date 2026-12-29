import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { ProcessingService } from './processing.service.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { OcrModule } from '../ocr/ocr.module.js';

@Module({
  imports: [
    OcrModule,
    CategoriesModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      // Sans destination, le fichier reste en mémoire jusqu'à sa vérification.
      useFactory: (config: ConfigService) => ({
        limits: {
          fileSize: config.getOrThrow<number>('MAX_FILE_SIZE_MB') * 1024 * 1024,
          files: 1,
          fields: 0,
        },
        // Conserve les accents des noms de fichiers.
        defParamCharset: 'utf8',
      }),
    }),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, ProcessingService],
})
export class DocumentsModule {}
