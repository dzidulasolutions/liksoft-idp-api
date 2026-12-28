# IDP API

API de traitement documentaire (NestJS, Prisma, PostgreSQL).

## Prérequis
Node.js 24, PostgreSQL 18, Git.

## Installation
1. Créer la base : `psql -U postgres -h localhost -f scripts/create-database.sql`
2. Définir le mot de passe : `psql -U postgres -h localhost -c "\password idp_user"`
3. `cp .env.example .env`, puis y saisir le mot de passe
4. `npm ci` (`.env` doit exister avant cette commande)
5. `npx prisma migrate deploy`, puis créer un compte avec `scripts/create-user.mjs`

Sous Git Bash, préfixer les commandes `psql` par `winpty`.

## Commandes
- `npm run start:dev` : démarrage en développement
- `npm run build` et `npm run lint`
- `npm test` et `npm run test:e2e` (la base doit être démarrée)

## Adresses
- Santé : http://localhost:3001/api/v1/health
- Documentation : http://localhost:3001/api/docs
