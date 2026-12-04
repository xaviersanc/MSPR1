// Point d'entrée de l'API pour les écrans : configure le client avec les variables d'Expo.
import { createApi } from './client.js';

export { ApiError } from './client.js';

// EXPO_PUBLIC_* : lus au build et inclus dans l'app (jamais de secret). Accès en notation
// pointée obligatoire pour qu'Expo les remplace.
export const api = createApi({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
});

export const { session, preferences, goals, challenges, progress } = api;
