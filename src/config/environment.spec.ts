import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  const DATABASE_URL = 'postgresql://user:secret@localhost:5432/db';
  const JWT_SECRET = 'a'.repeat(32);

  it('utilise le port 3001 par défaut', () => {
    expect(validateEnvironment({ DATABASE_URL, JWT_SECRET }).PORT).toBe(3001);
  });

  it('refuse une adresse de base absente', () => {
    expect(() => validateEnvironment({ JWT_SECRET })).toThrow('DATABASE_URL');
  });

  it('refuse un port invalide', () => {
    expect(() =>
      validateEnvironment({ DATABASE_URL, JWT_SECRET, PORT: 'abc' }),
    ).toThrow('PORT');
  });

  it('refuse un secret trop court', () => {
    expect(() =>
      validateEnvironment({ DATABASE_URL, JWT_SECRET: 'court' }),
    ).toThrow('JWT_SECRET');
  });
});
