import { Injectable } from '@nestjs/common';
import { createCanvas } from '@napi-rs/canvas';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { getDocument, version } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFPageProxy } from 'pdfjs-dist';
import { TesseractService } from './tesseract.service.js';

export interface ExtractedPage {
  pageNumber: number;
  text: string;
  method: 'text' | 'ocr';
  engine: string;
}

// Bornes contre les fichiers conçus pour épuiser la mémoire ou le processeur.
const MAX_PAGES = 20;
const MAX_PIXELS = 20_000_000;
// En dessous, une page est considérée comme scannée.
const MIN_TEXT_LENGTH = 20;

// Décodeurs (JBIG2, JPEG 2000, fréquents dans les scans) et polices de pdfjs.
const PDFJS_DIR = dirname(
  createRequire(import.meta.url).resolve('pdfjs-dist/package.json'),
);

@Injectable()
export class TextExtractionService {
  constructor(private readonly tesseract: TesseractService) {}

  async extract(content: Buffer, mimeType: string): Promise<ExtractedPage[]> {
    if (mimeType !== 'application/pdf') {
      const result = await this.tesseract.recognize(content);
      return [{ pageNumber: 1, method: 'ocr', ...result }];
    }

    const task = getDocument({
      data: new Uint8Array(content),
      maxImageSize: MAX_PIXELS,
      wasmUrl: `${PDFJS_DIR}/wasm/`,
      cMapUrl: `${PDFJS_DIR}/cmaps/`,
      standardFontDataUrl: `${PDFJS_DIR}/standard_fonts/`,
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > MAX_PAGES) {
        throw new Error(`Plus de ${MAX_PAGES} pages`);
      }

      const pages: ExtractedPage[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const { items } = await page.getTextContent();
        const text = items
          .map((item) =>
            'str' in item ? item.str + (item.hasEOL ? '\n' : '') : '',
          )
          .join('')
          .trim();

        if (text.length >= MIN_TEXT_LENGTH) {
          pages.push({
            pageNumber,
            text,
            method: 'text',
            engine: `pdfjs ${version}`,
          });
        } else {
          const result = await this.tesseract.recognize(
            await this.render(page),
          );
          pages.push({ pageNumber, method: 'ocr', ...result });
        }
      }
      return pages;
    } finally {
      await task.destroy();
    }
  }

  private async render(page: PDFPageProxy): Promise<Buffer> {
    const base = page.getViewport({ scale: 1 });
    // Environ 200 points par pouce, réduit pour les très grandes pages.
    const scale = Math.min(
      2.8,
      Math.sqrt(MAX_PIXELS / (base.width * base.height)),
    );
    const viewport = page.getViewport({ scale });
    const canvas = createCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height),
    );
    await page.render({
      canvas: null,
      // Le contexte de @napi-rs/canvas est compatible avec celui du navigateur.
      canvasContext: canvas.getContext(
        '2d',
      ) as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;
    return canvas.toBuffer('image/png');
  }
}
