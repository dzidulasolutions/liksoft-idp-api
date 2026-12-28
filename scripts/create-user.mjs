// Crée un compte (pas d'inscription publique). Nécessite `npm run build`.
import argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

process.loadEnvFile();
const { USER_EMAIL, USER_PASSWORD, DATABASE_URL } = process.env;
if (!USER_EMAIL || !USER_PASSWORD || USER_PASSWORD.length < 12) {
  console.error('USER_EMAIL et USER_PASSWORD (12 caractères minimum) requis.');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: DATABASE_URL }),
});
try {
  await prisma.user.create({
    data: {
      email: USER_EMAIL.toLowerCase(),
      passwordHash: await argon2.hash(USER_PASSWORD),
    },
  });
  console.log('Compte créé.');
} finally {
  await prisma.$disconnect();
}
