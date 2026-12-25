import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  const DATABASE_URL = 'postgresql://user:secret@localhost:5432/db';

  it('utilise le port 3001 par défaut', () => {
    expect(validateEnvironment({ DATABASE_URL }).PORT).toBe(3001);
  });

  it('refuse une adresse de base absente', () => {
    expect(() => validateEnvironment({})).toThrow('DATABASE_URL');
  });

  it('refuse un port invalide', () => {
    expect(() => validateEnvironment({ DATABASE_URL, PORT: 'abc' })).toThrow(
      'PORT',
    );
  });
});
