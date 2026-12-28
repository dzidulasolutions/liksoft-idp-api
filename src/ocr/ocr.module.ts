import { Module } from '@nestjs/common';
import { TesseractService } from './tesseract.service.js';
import { TextExtractionService } from './text-extraction.service.js';

@Module({
  providers: [TesseractService, TextExtractionService],
  exports: [TextExtractionService],
})
export class OcrModule {}
