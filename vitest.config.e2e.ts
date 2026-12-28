import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // La file de traitement est partagée : un fichier de test à la fois.
    fileParallelism: false,
    testTimeout: 60_000,
  },
});
