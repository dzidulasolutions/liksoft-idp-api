import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/prisma.service.js';

describe('Authentification (e2e)', () => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'mot-de-passe-de-test';
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: { email, passwordHash: await argon2.hash(password) },
    });
  });

  afterAll(async () => {
    await prisma.user.delete({ where: { email } });
    await app.close();
  });

  const login = (body: object) =>
    request(app.getHttpServer()).post('/api/v1/auth/login').send(body);

  it('connecte un utilisateur et retourne son profil', async () => {
    const { body } = await login({ email, password }).expect(200);
    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .expect(200);
    expect(me.body.email).toBe(email);
  });

  it('refuse un mauvais mot de passe', async () => {
    await login({ email, password: 'faux' }).expect(401);
  });

  it('refuse des données invalides', async () => {
    await login({ email: 'pas-un-email', password }).expect(400);
  });

  it('refuse le profil sans jeton', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });
});
