// Erreur HTTP métier : status + code stable + message sûr (jamais de détail technique).
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}
