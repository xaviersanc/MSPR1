'use client';
// P5 – Progression (KAN-69). Synthèse STRICTEMENT personnelle (RG-PROG-01), sans classement
// (RG-PROG-04). Un indicateur absent donne un état vide, jamais une erreur (RG-PROG-03).
// REC-10 attend aussi : objectifs CLOSED, participations LEFT et COMPLETED → affichés ici.
import Link from 'next/link';
import { useCallback } from 'react';
import { progress } from '@/services/api';
import { useLoad } from '@/components/pulse/useLoad';
import { Alert, EmptyState, Icon, LoadingCard, ProgressBar, StatusBadge } from '@/components/pulse/ui';
import { LABELS, actionMessage, formatNumber, formatPeriod, percent } from '@/components/pulse/labels';

// Indicateurs affichés en état vide s'ils manquent (cas de démo : Alex n'en a aucun).
const OPTIONAL_METRICS = [
  { type: 'WELLBEING_CHECKINS', title: 'Check-ins bien-être', icon: 'minus',
    empty: 'Pas encore de donnée cette semaine. Elle apparaîtra ici dès votre premier check-in.' },
  { type: 'HYDRATION_DAYS', title: 'Jours d’hydratation', icon: 'drop',
    empty: 'Rien à afficher pour l’instant.', action: <Link href="/espace/objectifs">Créer un objectif hydratation</Link> },
];

export default function ProgressionPage() {
  const load = useCallback(() => progress.summary(), []);
  const { status, data, error } = useLoad(load);

  return (
    <main className="main" id="contenu">
      <div className="page-head">
        <div>
          <h1>Ma progression</h1>
          <p>
            {status === 'ready' && data.period ? `Semaine du ${formatPeriod(data.period.start, data.period.end)} · ` : ''}
            synthèse personnelle, sans comparaison.
          </p>
        </div>
      </div>
      {status === 'loading' && <LoadingCard label="Chargement de votre progression…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && <Summary data={data} />}
    </main>
  );
}

function Kpi({ label, value, tone, color }) {
  return (
    <div className="card" style={{ borderColor: color }}>
      <p className="small muted" style={{ fontWeight: 700 }}>{label}</p>
      <p className={`kpi kpi--${tone}`}>{value}</p>
    </div>
  );
}

function Summary({ data }) {
  const metric = (type) => data.metrics.find((m) => m.metricType === type);
  const show = (m) => (m ? `${formatNumber(m.value)} ${m.unit}` : '—');
  const activeDays = metric('WEEKLY_ACTIVE_DAYS');
  const streak = metric('STREAK_DAYS');

  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Jours actifs" value={show(activeDays)} tone="blue" color="var(--blue)" />
        <Kpi label="Série en cours" value={show(streak)} tone="teal" color="var(--brand-teal)" />
        <Kpi label="Objectifs actifs" value={data.counts.activeGoals} tone="green" color="var(--green)" />
        <Kpi label="Défis actifs" value={data.counts.activeParticipations} tone="orange" color="var(--orange)" />
      </div>

      <div className="grid grid-2" style={{ marginTop: 24 }}>
        <section className="card card--blue stack" aria-labelledby="t-o">
          <h2 id="t-o">Mes objectifs</h2>
          {data.goals.length === 0 && <p className="small muted">Aucun objectif pour le moment. <Link href="/espace/objectifs">Créer un objectif</Link></p>}
          {data.goals.map((g) => (
            <div className="stack-sm" key={g.goalId}>
              <div className="progress-meta">
                <span>{g.label} <StatusBadge kind="goal" status={g.status} /></span>
                <strong style={{ color: 'var(--blue-strong)' }}>{percent(g.currentValue, g.targetValue)} %</strong>
              </div>
              <ProgressBar current={g.currentValue} target={g.targetValue} tone={g.status === 'CLOSED' ? 'green' : ''} label={g.label} />
            </div>
          ))}
        </section>

        <section className="card card--teal stack" aria-labelledby="t-d">
          <h2 id="t-d">Mes participations</h2>
          {data.participations.length === 0 && <p className="small muted">Aucune participation pour le moment. <Link href="/espace/defis">Découvrir les défis</Link></p>}
          {data.participations.map((p) => (
            <div key={p.participationId} className="row between" style={{ alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontWeight: 700 }}>{p.title}</p>
                <p className="cat">{LABELS.category[p.category] ?? ''}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <StatusBadge kind="participation" status={p.status} />
                <p className="small" style={{ marginTop: 4 }}>{formatNumber(p.progressValue)} {p.unit}</p>
              </div>
            </div>
          ))}
          <p className="xs muted">Aucun classement entre salariés.</p>
        </section>
      </div>

      <h2 style={{ margin: '32px 0 12px' }}>Autres indicateurs</h2>
      <div className="grid grid-2">
        {OPTIONAL_METRICS.map((def) => {
          const m = metric(def.type);
          if (!m) return <EmptyState key={def.type} inline icon={def.icon} title={def.title} text={def.empty} action={def.action} />;
          return (
            <div key={def.type} className="card empty--inline" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Icon name={def.icon} width={28} height={28} />
              <div><h3 style={{ margin: 0 }}>{def.title}</h3><p className="kpi kpi--teal" style={{ fontSize: '1.25rem' }}>{show(m)}</p></div>
            </div>
          );
        })}
      </div>
    </>
  );
}
