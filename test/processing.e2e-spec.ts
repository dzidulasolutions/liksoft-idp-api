import { createCanvas } from '@napi-rs/canvas';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/prisma.service.js';

function image(format: 'image/png' | 'image/jpeg'): Buffer {
  const canvas = createCanvas(900, 300);
  const context = canvas.getContext('2d');
  context.fillStyle = 'white';
  context.fillRect(0, 0, 900, 300);
  context.fillStyle = 'black';
  context.font = '64px Arial';
  context.fillText('FACTURE FICTIVE', 60, 110);
  context.fillText('Total 125000 XOF', 60, 220);
  return format === 'image/png'
    ? canvas.toBuffer('image/png')
    : canvas.toBuffer('image/jpeg');
}

/** PDF minimal d'une page ne contenant qu'une image, comme un scan. */
function scannedPdf(): Buffer {
  const jpeg = image('image/jpeg');
  const draw = 'q 450 0 0 150 0 0 cm /I Do Q';
  const objects = [
    Buffer.from('<</Type/Catalog/Pages 2 0 R>>'),
    Buffer.from('<</Type/Pages/Kids[3 0 R]/Count 1>>'),
    Buffer.from(
      '<</Type/Page/Parent 2 0 R/MediaBox[0 0 450 150]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>',
    ),
    Buffer.concat([
      Buffer.from(
        `<</Type/XObject/Subtype/Image/Width 900/Height 300/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`,
      ),
      jpeg,
      Buffer.from('\nendstream'),
    ]),
    Buffer.from(`<</Length ${draw.length}>>stream\n${draw}\nendstream`),
  ];
  return Buffer.concat([
    Buffer.from('%PDF-1.4\n'),
    ...objects.map((body, index) =>
      Buffer.concat([
        Buffer.from(`${index + 1} 0 obj\n`),
        body,
        Buffer.from('\nendobj\n'),
      ]),
    ),
    Buffer.from('trailer<</Root 1 0 R>>\n%%EOF'),
  ]);
}

describe('Lecture des documents (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  let userId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    const user = await prisma.user.create({
      data: { email: `ocr-${Date.now()}@example.com`, passwordHash: '-' },
    });
    userId = user.id;
    token = await new JwtService({
      secret: app.get(ConfigService).getOrThrow<string>('JWT_SECRET'),
    }).signAsync({ sub: user.id, email: user.email });
  });

  afterAll(async () => {
    const where = { ownerId: userId };
    const directory = app.get(ConfigService).getOrThrow<string>('STORAGE_DIR');
    for (const { storageKey } of await prisma.document.findMany({ where })) {
      await rm(join(directory, storageKey), { force: true });
    }
    await prisma.document.deleteMany({ where });
    await prisma.user.delete({ where: { id: userId } });
    await app.close();
  });

  const call = (method: 'get' | 'post', path: string) =>
    request(app.getHttpServer())
      [method](`/api/v1/documents${path}`)
      .set('Authorization', `Bearer ${token}`);

  async function processFile(content: Buffer, name: string) {
    const { body } = await call('post', '').attach('file', content, name);
    await call('post', `/${body.id}/process`).expect(202);
    for (let attempt = 0; attempt < 60; attempt++) {
      const result = (await call('get', `/${body.id}/result`)).body;
      if (['completed', 'failed'].includes(result.status)) return result;
      await new Promise((done) => setTimeout(done, 500));
    }
    throw new Error('Traitement trop long');
  }

  it('lit une image et refuse de la retraiter', async () => {
    const result = await processFile(image('image/png'), 'facture.png');
    expect(result.status).toBe('completed');
    expect(result.pages[0].text).toContain('125000');
    await call('post', `/${result.id}/process`).expect(409);
  });

  it('classe le document, que l’utilisateur peut corriger', async () => {
    const result = await processFile(image('image/png'), 'facture.png');
    expect(result.category.code).toBe('invoice');

    const { body } = await request(app.getHttpServer())
      .patch(`/api/v1/documents/${result.id}/category`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'receipt' })
      .expect(200);
    expect(body.proposedCategory.code).toBe('invoice');
    expect(body.category.code).toBe('receipt');
  });

  it('reclasse avec une catégorie ajoutée après la lecture', async () => {
    const result = await processFile(image('image/png'), 'facture.png');
    const code = `test_${Date.now()}`;
    await request(app.getHttpServer())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code,
        name: 'Test',
        strongKeywords: ['facture fictive', 'total 125000'],
        weakKeywords: [],
      })
      .expect(201);
    try {
      const { body } = await call('post', `/${result.id}/classify`).expect(200);
      expect(body.category.code).toBe(code);
    } finally {
      await prisma.category.delete({ where: { code } });
    }
  });

  it('lit un PDF scanné', async () => {
    const result = await processFile(scannedPdf(), 'scan.pdf');
    expect(result.status).toBe('completed');
    expect(result.pages[0]).toMatchObject({ method: 'ocr' });
    expect(result.pages[0].text).toContain('125000');
  });

  it("marque en échec un PDF illisible sans arrêter l'API", async () => {
    const result = await processFile(Buffer.from('%PDF-1.4 abîmé'), 'x.pdf');
    expect(result.status).toBe('failed');
    expect(result.failureReason).toBe('Lecture du document impossible');
  });
});
