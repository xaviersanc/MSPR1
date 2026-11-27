'use client';
// Mon espace (tableau de bord). Aucune donnée propre : résumé des autres pages.
// Les compteurs sont CALCULÉS à l'affichage (jamais stockés) : voir le PDF « Données par page ».
import Link from 'next/link';
import { useCallback } from 'react';
import { challenges, goals, preferences, progress } from '@/services/api';
import { useSession } from '@/components/pulse/SessionProvider';
import { useLoad } from '@/components/pulse/useLoad';
import { Alert, LoadingCard, ProgressBar, StatusBadge } from '@/components/pulse/ui';
import { LABELS, actionMessage, formatNumber, formatPeriod } from '@/components/pulse/labels';

async function loadDashboard() {
  // Chaque bloc est indépendant : une donnée absente n'empêche pas d'afficher les autres.
  const [g, c, p, prefs] = await Promise.all([
    goals.list(),
    challenges.list(),
    progress.summary(),
    preferences.get().catch((err) => (err.status === 404 ? null : Promise.reject(err))),
  ]);
  return { goals: g, challenges: c, summary: p, prefs };
}

export default function DashboardPage() {
  const { identity } = useSession();
  const load = useCallback(loadDashboard, []);
  const { status, data, error } = useLoad(load);
  const firstName = identity.displayName.split(' ')[0];

  return (
    <main className="main" id="contenu">
      <div className="page-head">
        <div><h1>Bonjour {firstName}</h1><p>Voici un aperçu de votre espace personnel.</p></div>
      </div>

      {status === 'loading' && <LoadingCard label="Chargement de votre espace…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && <Dashboard data={data} />}
    </main>
  );
}

function Dashboard({ data }) {
  const activeGoals = data.goals.filter((g) => g.status === 'ACTIVE');
  const activeChallenges = data.challenges.filter((c) => c.myParticipation?.status === 'ACTIVE');
  const streak = data.summary.metrics.find((m) => m.metricType === 'STREAK_DAYS');
  const p = data.prefs;

  return (
    <>
      <div className="grid grid-4">
        <Link className="card card--blue" href="/espace/objectifs">
          <h3>Objectifs</h3>
          <p className="kpi kpi--blue">{activeGoals.length} {activeGoals.length > 1 ? 'actifs' : 'actif'}</p>
          <span className="card-link" style={{ color: 'var(--blue-strong)' }}>Voir mes objectifs →</span>
        </Link>
        <Link className="card card--teal" href="/espace/defis">
          <h3>Défis</h3>
          <p className="kpi kpi--teal">{activeChallenges.length} participation{activeChallenges.length > 1 ? 's actives' : ' active'}</p>
          <span className="card-link">Découvrir les défis →</span>
        </Link>
        <Link className="card card--green" href="/espace/progression">
          <h3>Progression</h3>
          <p className="kpi kpi--green">{streak ? `${formatNumber(streak.value)} ${streak.unit} de suivi` : 'Pas encore de suivi'}</p>
          <span className="card-link" style={{ color: 'var(--green-strong)' }}>Voir ma progression →</span>
        </Link>
        <Link className="card card--navy" href="/espace/preferences">
          <h3>Préférences</h3>
          <p className="kpi kpi--navy" style={{ fontSize: '1.125rem' }}>
            {p ? `${LABELS.category[p.themePrioritaire]} · rappels ${p.frequenceRappel === 'AUCUN' ? 'désactivés' : `le ${LABELS.moment[p.momentPrefere].toLowerCase()}`}` : 'À définir'}
          </p>
          <span className="card-link" style={{ color: 'var(--blue-strong)' }}>Modifier mes préférences →</span>
        </Link>
      </div>

      <div className="split" style={{ marginTop: 24 }}>
        <section className="card stack" aria-labelledby="t-goals">
          <div className="row between"><h2 id="t-goals">Mes objectifs en cours</h2><Link className="small" href="/espace/objectifs">Tout voir</Link></div>
          {activeGoals.length === 0 && <p className="small muted">Aucun objectif actif pour le moment. <Link href="/espace/objectifs">Créer un objectif</Link></p>}
          {activeGoals.map((g) => (
            <div className="stack-sm" key={g.goalId}>
              <div className="progress-meta"><strong>{g.label}</strong><span>{formatNumber(g.currentValue)} / {formatNumber(g.targetValue)} {g.unit}</span></div>
              <ProgressBar current={g.currentValue} target={g.targetValue} label={g.label} />
            </div>
          ))}
        </section>

        <section className="card stack" aria-labelledby="t-chal">
          <h2 id="t-chal">Mes défis en cours</h2>
          {activeChallenges.length === 0 && <p className="small muted">Vous ne participez à aucun défi pour le moment. <Link href="/espace/defis">Découvrir les défis</Link></p>}
          {activeChallenges.map((c) => (
            <div key={c.challengeId} className="stack-sm">
              <div className="row between"><strong>{c.title}</strong><StatusBadge kind="challenge" status={c.status} /></div>
              <p className="cat">{LABELS.category[c.category]} · {formatPeriod(c.startDate, c.endDate)}</p>
              <p className="kpi kpi--teal" style={{ fontSize: '1.25rem' }}>{formatNumber(c.myParticipation.progressValue)} {c.unit}</p>
            </div>
          ))}
          <p className="xs muted">Votre progression personnelle. Aucun classement entre salariés.</p>
        </section>
      </div>
    </>
  );
}
