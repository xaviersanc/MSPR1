// Chargement du tableau de bord bloc par bloc (Promise.allSettled) : un bloc en erreur
// n'empêche pas d'afficher les autres. Sans dépendance React (testé avec node:test).
//
// Résultat : { goals, challenges, summary, prefs } avec pour chacun { ok, value } ;
// `authError` est renseigné si un bloc a échoué pour une raison de session (401, ou 403
// compte désactivé) : l'écran met alors fin à la session au lieu d'afficher un bloc vide.
const isAuthError = (err) => err?.status === 401 || (err?.status === 403 && err.code === 'AUTH_ACCOUNT_DISABLED');

export async function settleDashboard(promises) {
  const keys = Object.keys(promises);
  const results = await Promise.allSettled(keys.map((k) => promises[k]));
  const out = { authError: null };
  results.forEach((r, i) => {
    const key = keys[i];
    if (r.status === 'fulfilled') {
      out[key] = { ok: true, value: r.value };
    } else if (key === 'prefs' && r.reason?.code === 'PREFERENCES_NOT_FOUND') {
      out[key] = { ok: true, value: null }; // aucune préférence : état « À définir », pas une erreur
    } else {
      if (isAuthError(r.reason) && !out.authError) out.authError = r.reason;
      out[key] = { ok: false, value: null };
    }
  });
  return out;
}
