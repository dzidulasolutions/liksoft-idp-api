export interface EnvironmentVariables {
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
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
  // La valeur n'est jamais reprise dans le message : elle contient le mot de passe.
  if (
    typeof databaseUrl !== 'string' ||
    !databaseUrl.startsWith('postgresql://')
  ) {
    throw new Error('DATABASE_URL doit être définie et commencer par postgresql://');
  }

  const jwtSecret = config.JWT_SECRET;
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET doit contenir au moins 32 caractères');
  }

  return { PORT: port, DATABASE_URL: databaseUrl, JWT_SECRET: jwtSecret };
}
