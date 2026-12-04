// Erreur renvoyée par services/api. Le `code` est stable (format {code, message} de l'équipe) :
// les écrans choisissent leur message à partir du code, jamais à partir d'un texte serveur.
export class ApiError extends Error {
  constructor(status, code, message = 'Erreur') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}
