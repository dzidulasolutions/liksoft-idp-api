-- CREATEDB : requis par Prisma Migrate pour sa base temporaire (développement).
CREATE ROLE idp_user LOGIN CREATEDB;
CREATE DATABASE idp_db OWNER idp_user;
-- Empêche les autres utilisateurs de se connecter à cette base.
REVOKE ALL ON DATABASE idp_db FROM PUBLIC;
