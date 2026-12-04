// Écran d'arrivée selon le rôle retourné par le service d'authentification (P1).
// L'application est l'espace UTILISATEUR ; l'administration fonctionnelle (F6, M4) reste sur le web.
export const homeFor = (identity) => (identity?.role === 'FUNCTIONAL_ADMIN' ? '/administration' : '/espace');
