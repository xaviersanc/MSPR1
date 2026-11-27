import { withAuth } from '@/lib/guards';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';

// Exemple de route réservée à FUNCTIONAL_ADMIN (REC-12 : un USER reçoit 403 en accès
// direct). M4 s'appuie sur le même modèle pour les routes admin des défis.
export const GET = withAuth(({ identity }) => json({ status: 'ok', role: identity.role }), {
  roles: ['FUNCTIONAL_ADMIN'],
});
