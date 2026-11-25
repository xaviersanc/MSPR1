// Codes d'erreur de HAC-API-001.
import { HttpError } from '../lib/errors.js';

export const AUTH_CODES = {
  BAD_REQUEST: 'AUTH_BAD_REQUEST',
  INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
  ACCOUNT_DISABLED: 'AUTH_ACCOUNT_DISABLED',
  SERVICE_UNAVAILABLE: 'AUTH_SERVICE_UNAVAILABLE',
  INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
};

export const authErrors = {
  badRequest: () => new HttpError(400, AUTH_CODES.BAD_REQUEST, 'Requête invalide : email et mot de passe requis.'),
  invalidCredentials: () => new HttpError(401, AUTH_CODES.INVALID_CREDENTIALS, 'Identifiants invalides.'),
  accountDisabled: () => new HttpError(403, AUTH_CODES.ACCOUNT_DISABLED, 'Ce compte est désactivé.'),
  unavailable: () => new HttpError(503, AUTH_CODES.SERVICE_UNAVAILABLE, "Le service d'authentification est momentanément indisponible."),
  invalidToken: () => new HttpError(401, AUTH_CODES.INVALID_TOKEN, 'Jeton invalide ou expiré.'),
};
