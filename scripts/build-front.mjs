// Construit le front utilisateur (application React Native / Expo de mobile/) en version web
// et le place dans public/, pour que le serveur Next le serve sur la MÊME origine que l'API :
// le cookie de session httpOnly fonctionne sans CORS, en local comme sur Vercel.
//
//   node scripts/build-front.mjs            reconstruit toujours
//   node scripts/build-front.mjs --if-absent ne fait rien si le front est déjà construit (predev)
//
// Les routes servies (/, /connexion, /espace/...) sont déclarées dans next.config.mjs.
// Variables reprises de l'environnement (jamais de secret, elles finissent dans le navigateur) :
//   EXPO_PUBLIC_DATA_SOURCE   demo (défaut) ou api, quand toutes les routes F2 à F5 existent ;
//   EXPO_PUBLIC_LIVE_FEATURES fonctions déjà livrées par M2 (défaut : « preferences »).
import { execSync } from 'node:child_process';
import { cpSync, existsSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const mobile = join(root, 'mobile');
const dist = join(mobile, 'dist');
const pub = join(root, 'public');
// Fichiers produits par l'export (ignorés par Git, voir .gitignore).
const OUTPUTS = ['pulse.html', '_expo', 'assets', 'favicon.ico'];

if (process.argv.includes('--if-absent') && existsSync(join(pub, 'pulse.html'))) process.exit(0);

const run = (cmd, cwd, env = {}) => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });

if (!existsSync(join(mobile, 'node_modules'))) {
  console.log('[front] installation des dépendances de mobile/');
  run('npm ci --no-audit --no-fund', mobile);
}

console.log('[front] export web de l’application Expo');
rmSync(dist, { recursive: true, force: true });
run('npx expo export --platform web --output-dir dist', mobile, {
  // « / » : les appels partent vers la même origine que la page (le serveur Next).
  EXPO_PUBLIC_API_URL: '/',
  EXPO_PUBLIC_DATA_SOURCE: process.env.EXPO_PUBLIC_DATA_SOURCE || 'demo',
  // EXPO_PUBLIC_LIVE_FEATURES : repris tel quel s'il est défini, sinon défaut de mobile/src/api/index.js.
});

for (const name of OUTPUTS) rmSync(join(pub, name), { recursive: true, force: true });
renameSync(join(dist, 'index.html'), join(dist, 'pulse.html'));
for (const name of OUTPUTS) {
  if (existsSync(join(dist, name))) cpSync(join(dist, name), join(pub, name), { recursive: true });
}
rmSync(dist, { recursive: true, force: true });
console.log('[front] prêt : public/pulse.html');
