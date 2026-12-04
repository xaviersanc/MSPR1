// Point d'entrée de l'API pour les écrans : configure le client avec les variables d'Expo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createApi } from './client.js';
import { setDemoStorage } from './demoBackend.js';

export { ApiError } from './client.js';

setDemoStorage(AsyncStorage);

// EXPO_PUBLIC_* : lus au build et inclus dans l'app (jamais de secret). Accès en notation
// pointée obligatoire pour qu'Expo les remplace.
export const api = createApi({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
  dataSource: process.env.EXPO_PUBLIC_DATA_SOURCE ?? 'demo',
  // Fonctions déjà livrées par M2, branchées sur le serveur (ex. « preferences,goals »).
  liveFeatures: (process.env.EXPO_PUBLIC_LIVE_FEATURES ?? '').split(',').map((s) => s.trim()).filter(Boolean),
});

export const { session, preferences, goals, challenges, progress, usingDemoData } = api;
