'use client';
// Coquille de l'espace utilisateur (KAN-63) : en-tête, navigation, barre d'onglets mobile,
// rappel de confidentialité. Responsive : onglets en bas sur smartphone, menu en haut ailleurs.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { USING_DEMO_DATA } from '@/services/api';
import { useSession } from './SessionProvider';
import { Icon } from './ui';

const NAV = [
  { href: '/espace', label: 'Mon espace', short: 'Accueil', icon: 'home' },
  { href: '/espace/objectifs', label: 'Objectifs', short: 'Objectifs', icon: 'target' },
  { href: '/espace/defis', label: 'Défis', short: 'Défis', icon: 'flag' },
  { href: '/espace/progression', label: 'Progression', short: 'Progression', icon: 'chart' },
  { href: '/espace/preferences', label: 'Préférences', short: 'Profil', icon: 'user' },
];

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export function AppShell({ children }) {
  const pathname = usePathname();
  const { identity, logout } = useSession();
  const isCurrent = (href) => (href === '/espace' ? pathname === '/espace' : pathname.startsWith(href));
  // Le lien n'est qu'un raccourci : l'accès à /admin est contrôlé par le serveur (M1, M4).
  const isAdmin = identity.role === 'FUNCTIONAL_ADMIN';

  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <header className="topbar">
        <div className="topbar__in">
          <Link className="brand" href="/espace">PULSE<small>HealthAI Coach</small></Link>
          <nav className="nav" aria-label="Navigation principale">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={isCurrent(item.href) ? 'page' : undefined}>{item.label}</Link>
            ))}
            {isAdmin && <Link href="/admin">Administration</Link>}
          </nav>
          <div className="user">
            <span className="avatar" aria-hidden="true">{initials(identity.displayName)}</span>
            <span className="user__name">{identity.displayName}</span>
            <button className="linklike" type="button" onClick={logout}>Déconnexion</button>
          </div>
        </div>
      </header>

      {USING_DEMO_DATA && (
        <p className="xs" style={{ background: 'var(--orange-bg)', color: 'var(--orange-strong)', textAlign: 'center', padding: '6px 12px', margin: 0 }}>
          Version de développement : les objectifs, défis et préférences sont simulés dans ce navigateur en attendant les API métier.
        </p>
      )}

      {children}

      <p className="privacy-foot">
        <Icon name="shield" width={14} height={14} />
        Vos données restent personnelles : votre employeur n’y a pas accès.
      </p>

      <nav className="tabbar" aria-label="Navigation mobile">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} aria-current={isCurrent(item.href) ? 'page' : undefined}>
            <Icon name={item.icon} />{item.short}
          </Link>
        ))}
      </nav>
    </>
  );
}
