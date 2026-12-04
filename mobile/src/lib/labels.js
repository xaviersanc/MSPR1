// Libellés, formats et messages de l'application PULSE (M3), repris du front web
// (components/pulse/labels.js) : mêmes codes, mêmes textes.
// La base et l'API stockent des CODES (OPEN, ACTIVITE...) ; l'écran affiche du français.
// Tous les textes visibles sont ici : ton sobre et rassurant, jamais médical ni culpabilisant
// (HAC-PROD-001 §8), jamais de détail technique (ACC-SEC-07).

export const CATEGORIES = ['ACTIVITE', 'SOMMEIL', 'HYDRATATION', 'STRESS', 'NUTRITION'];
export const UNITS = ['pas/jour', 'min/jour', 'min/semaine', 'h/nuit', 'L/jour', 'séances/jour', 'séances/semaine', 'jours/semaine', 'portions/jour'];
export const FREQUENCES = ['QUOTIDIEN', 'HEBDOMADAIRE', 'AUCUN'];
export const MOMENTS = ['MATIN', 'MIDI', 'SOIR'];

export const LABELS = {
  category: { ACTIVITE: 'Activité', SOMMEIL: 'Sommeil', HYDRATATION: 'Hydratation', STRESS: 'Stress', NUTRITION: 'Nutrition' },
  frequence: { QUOTIDIEN: 'Quotidien', HEBDOMADAIRE: 'Hebdomadaire', AUCUN: 'Aucun rappel' },
  moment: { MATIN: 'Matin', MIDI: 'Midi', SOIR: 'Soir' },
  goalStatus: { ACTIVE: 'Actif', SUSPENDED: 'Suspendu', CLOSED: 'Clôturé' },
  challengeStatus: { OPEN: 'Ouvert', UPCOMING: 'À venir', CLOSED: 'Terminé' },
  participationStatus: { ACTIVE: 'Vous participez', LEFT: 'Quitté', COMPLETED: 'Complété' },
};

// Ton du badge pour chaque statut (couleur + pastille + libellé, jamais la couleur seule).
export const BADGE = {
  goal: { ACTIVE: 'teal', SUSPENDED: 'orange', CLOSED: 'green' },
  challenge: { OPEN: 'teal', UPCOMING: 'orange', CLOSED: 'grey' },
  participation: { ACTIVE: 'teal', LEFT: 'grey', COMPLETED: 'green' },
};

// ------------------------------------------------------------------ formats français
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
export const formatNumber = (n) => (typeof n === 'number' ? nf.format(n) : '—');

const parseDate = (iso) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`) : null);
const dShort = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const dLong = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
export const formatDate = (iso) => (iso ? dLong.format(parseDate(iso)) : '');
export function formatPeriod(start, end) {
  if (!start || !end) return '';
  return `${dShort.format(parseDate(start))} → ${dLong.format(parseDate(end))}`;
}

// Pourcentage d'avancement, plafonné à 100 % pour l'affichage (la valeur réelle reste intacte).
export function percent(current, target) {
  if (!(target > 0) || !(current >= 0)) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

// Saisie décimale française : accepte « 7,5 » comme « 7.5 ». Renvoie NaN si invalide.
export function parseDecimal(text) {
  const s = String(text ?? '').trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return Number.NaN;
  return Number(s);
}

// ------------------------------------------------------------------ messages
// Connexion (HAC-API-001) : 401, 403 et 503 ont chacun leur message (RG-AUTH-06).
export const LOGIN_MESSAGES = {
  AUTH_INVALID_CREDENTIALS: {
    tone: 'error',
    title: 'Connexion impossible',
    text: 'Adresse e-mail ou mot de passe incorrect. Vérifiez votre saisie et réessayez.',
  },
  AUTH_ACCOUNT_DISABLED: {
    tone: 'warning',
    title: 'Compte désactivé',
    text: 'Ce compte n’est plus autorisé à se connecter. Rapprochez-vous de votre référent HealthAI Coach.',
  },
  RATE_LIMITED: {
    tone: 'warning',
    title: 'Trop de tentatives',
    text: 'Pour protéger votre compte, la connexion est suspendue quelques minutes. Réessayez plus tard.',
  },
  AUTH_SERVICE_UNAVAILABLE: {
    tone: 'info',
    title: 'Service momentanément indisponible',
    text: 'La connexion ne peut pas aboutir pour le moment. Vos données ne sont pas en cause. Réessayez dans quelques instants.',
  },
  SESSION_EXPIRED: {
    tone: 'info',
    title: 'Session expirée',
    text: 'Pour protéger votre espace, reconnectez-vous.',
  },
};
// Toute autre réponse (réseau, réponse invalide, code inconnu) = indisponibilité.
export const loginMessage = (code) => LOGIN_MESSAGES[code] ?? LOGIN_MESSAGES.AUTH_SERVICE_UNAVAILABLE;

// Actions métier : refus et erreurs, toujours sans détail technique.
export const ACTION_MESSAGES = {
  ALREADY_JOINED: { tone: 'info', title: 'Vous participez déjà', text: 'Votre inscription à ce défi est active. Rien n’a été modifié.' },
  CHALLENGE_CLOSED: { tone: 'warning', title: 'Inscription impossible', text: 'Ce défi est terminé. Il reste consultable, mais on ne peut plus le rejoindre.' },
  CHALLENGE_UPCOMING: { tone: 'warning', title: 'Pas encore ouvert', text: 'Les inscriptions ouvriront au lancement du défi.' },
  NOT_PARTICIPATING: { tone: 'info', title: 'Aucune participation en cours', text: 'Vous ne participez pas à ce défi actuellement.' },
  GOAL_NOT_EDITABLE: { tone: 'warning', title: 'Modification impossible', text: 'Cet objectif n’est plus modifiable dans son état actuel.' },
  GOAL_TRANSITION_NOT_ALLOWED: { tone: 'warning', title: 'Action impossible', text: 'Cette action n’est pas possible dans l’état actuel de l’objectif.' },
  VALIDATION_ERROR: { tone: 'error', title: 'Saisie à vérifier', text: 'Certaines valeurs ne sont pas acceptées. Vérifiez le formulaire.' },
  NOT_FOUND: { tone: 'info', title: 'Élément introuvable', text: 'Cet élément n’existe pas ou n’est pas accessible.' },
  DEFAULT: { tone: 'info', title: 'Action non aboutie', text: 'L’action n’a pas pu être réalisée pour le moment. Réessayez dans quelques instants.' },
};
export function actionMessage(code) {
  if (ACTION_MESSAGES[code]) return ACTION_MESSAGES[code];
  if (typeof code === 'string' && code.endsWith('NOT_FOUND')) return ACTION_MESSAGES.NOT_FOUND;
  return ACTION_MESSAGES.DEFAULT;
}
