import { createHash, randomBytes } from 'node:crypto';

// Jeton opaque : 256 bits aléatoires, sans aucune information lisible. Seul son
// hachage SHA-256 est stocké en base (une fuite de la table ne donne pas de jeton valide).
export const generateToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');
