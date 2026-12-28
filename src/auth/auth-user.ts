/**
 * Utilisateur connecté. Le reste de l'application ne dépend que de ce type,
 * pour pouvoir remplacer l'authentification par celle d'une application hôte.
 */
export interface AuthUser {
  id: string;
  email: string;
}
