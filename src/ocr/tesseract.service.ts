import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

@Injectable()
export class TesseractService {
  private readonly command: string;
  private version?: string;

  constructor(config: ConfigService) {
    this.command = config.getOrThrow<string>('TESSERACT_PATH');
  }

  async recognize(image: Buffer): Promise<{ text: string; engine: string }> {
    const directory = await mkdtemp(join(tmpdir(), 'idp-ocr-'));
    try {
      const file = join(directory, 'image');
      await writeFile(file, image);
      // execFile n'interprète aucun shell. --psm 1 corrige l'orientation (osd).
      const { stdout } = await run(
        this.command,
        [file, 'stdout', '-l', 'fra+eng', '--psm', '1'],
        { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 },
      );
      return { text: stdout.trim(), engine: await this.getEngine() };
    } finally {
      // La copie temporaire du document ne doit pas rester sur le disque.
      await rm(directory, { recursive: true, force: true });
    }
  }

  private async getEngine(): Promise<string> {
    if (!this.version) {
      const { stdout } = await run(this.command, ['--version']);
      this.version = stdout.split('\n')[0].trim();
    }
    return this.version;
  }
}
