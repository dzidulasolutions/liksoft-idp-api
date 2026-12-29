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

describe('Documents (e2e)', () => {
  const PDF = Buffer.from('%PDF-1.7 document fictif');
  const ids: string[] = [];
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let owner: string;
  let other: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    // Jetons signés directement : la connexion est testée ailleurs.
    const jwt = new JwtService({
      secret: app.get(ConfigService).getOrThrow<string>('JWT_SECRET'),
    });
    const createUser = async (name: string) => {
      const user = await prisma.user.create({
        data: { email: `${name}-${Date.now()}@example.com`, passwordHash: '-' },
      });
      ids.push(user.id);
      return jwt.signAsync({ sub: user.id, email: user.email });
    };
    owner = await createUser('proprietaire');
    other = await createUser('autre');
  });

  afterAll(async () => {
    const where = { ownerId: { in: ids } };
    const directory = app.get(ConfigService).getOrThrow<string>('STORAGE_DIR');
    for (const { storageKey } of await prisma.document.findMany({ where })) {
      await rm(join(directory, storageKey), { force: true });
    }
    await prisma.document.deleteMany({ where });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  const upload = (content: Buffer, name = 'reçu.pdf') =>
    request(app.getHttpServer())
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${owner}`)
      .attach('file', content, name);

  const read = (path: string, token: string) =>
    request(app.getHttpServer())
      .get(`/api/v1/documents${path}`)
      .set('Authorization', `Bearer ${token}`);

  it('dépose un PDF, visible par son seul propriétaire', async () => {
    const { body } = await upload(PDF).expect(201);
    expect(body).toMatchObject({
      originalName: 'reçu.pdf',
      status: 'uploaded',
    });
    expect(body.storageKey).toBeUndefined();

    await read(`/${body.id}`, owner).expect(200);
    await read(`/${body.id}`, other).expect(404);
    expect((await read('', other).expect(200)).body).toEqual([]);
  });

  it('refuse un faux PDF', async () => {
    await upload(Buffer.from('pas un pdf')).expect(415);
  });

  it('refuse un fichier trop volumineux', async () => {
    await upload(Buffer.alloc(11 * 1024 * 1024)).expect(413);
  });

  it('refuse un dépôt sans jeton', async () => {
    await request(app.getHttpServer()).post('/api/v1/documents').expect(401);
  });
});
