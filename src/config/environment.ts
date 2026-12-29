export interface EnvironmentVariables {
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  STORAGE_DIR: string;
  MAX_FILE_SIZE_MB: number;
  TESSERACT_PATH: string;
}

/**
 * Valide les variables d'environnement au démarrage, pour échouer immédiatement
 * plutôt qu'à la première requête.
 *
 * @throws Error si une variable est absente ou invalide.
 */
export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const port = Number(config.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT doit être un entier compris entre 1 et 65535');
  }

  const databaseUrl = config.DATABASE_URL;
  // Les valeurs ne sont jamais reprises dans les messages : ce sont des secrets.
  if (
    typeof databaseUrl !== 'string' ||
    !databaseUrl.startsWith('postgresql://')
  ) {
    throw new Error(
      'DATABASE_URL doit être définie et commencer par postgresql://',
    );
  }

  const jwtSecret = config.JWT_SECRET;
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET doit contenir au moins 32 caractères');
  }

  const maxFileSize = Number(config.MAX_FILE_SIZE_MB ?? 10);
  if (!Number.isInteger(maxFileSize) || maxFileSize < 1 || maxFileSize > 50) {
    throw new Error(
      'MAX_FILE_SIZE_MB doit être un entier compris entre 1 et 50',
    );
  }

  const storageDir = config.STORAGE_DIR;

  return {
    PORT: port,
    DATABASE_URL: databaseUrl,
    JWT_SECRET: jwtSecret,
    STORAGE_DIR:
      typeof storageDir === 'string' && storageDir ? storageDir : 'storage',
    MAX_FILE_SIZE_MB: maxFileSize,
    TESSERACT_PATH:
      typeof config.TESSERACT_PATH === 'string' && config.TESSERACT_PATH
        ? config.TESSERACT_PATH
        : 'tesseract',
  };
}
