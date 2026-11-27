'use client';
// P4 – Défis (KAN-68). Le STATUT enregistré du défi fait foi (jamais les dates, qui sont passées).
// Action proposée selon le statut et la participation la plus récente de la personne :
//   OPEN + aucune participation active → « Rejoindre » (ou « Rejoindre à nouveau » après LEFT)
//   participation ACTIVE              → « Quitter le défi » (avec confirmation)
//   UPCOMING / CLOSED                  → aucune inscription possible (consultation seule)
import { useCallback, useEffect, useRef, useState } from 'react';
import { challenges } from '@/services/api';
import { useSession } from '@/components/pulse/SessionProvider';
import { useLoad } from '@/components/pulse/useLoad';
import { Alert, EmptyState, LoadingCard, StatusBadge } from '@/components/pulse/ui';
import { LABELS, actionMessage, formatNumber, formatPeriod } from '@/components/pulse/labels';

function participationLine(c) {
  const p = c.myParticipation;
  if (p?.status === 'ACTIVE') return { kind: 'participation', status: 'ACTIVE', text: 'Vous participez' };
  if (p?.status === 'COMPLETED') return { kind: 'participation', status: 'COMPLETED', text: 'Vous l’avez complété' };
  if (p?.status === 'LEFT') return { kind: 'muted', text: 'Vous avez quitté ce défi.' };
  if (c.status === 'UPCOMING') return { kind: 'muted', text: 'Les inscriptions ouvriront au lancement du défi.' };
  return null;
}

export default function DefisPage() {
  const { handleAuthError } = useSession();
  const load = useCallback(() => challenges.list(), []);
  const { status, data, error, reload } = useLoad(load);
  const [selectedId, setSelectedId] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const detailRef = useRef(null);
  const messageRef = useRef(null);

  // Par défaut, on ouvre le premier défi ouvert sans participation active.
  useEffect(() => {
    if (data && !selectedId) {
      const first = data.find((c) => c.status === 'OPEN' && c.myParticipation?.status !== 'ACTIVE') ?? data[0];
      setSelectedId(first?.challengeId ?? null);
    }
  }, [data, selectedId]);
  useEffect(() => { if (message) messageRef.current?.focus(); }, [message]);

  const selected = data?.find((c) => c.challengeId === selectedId) ?? null;

  function select(id) {
    setSelectedId(id);
    setConfirmLeave(false);
    setMessage(null);
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function run(action, success) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage(success);
    } catch (err) {
      if (handleAuthError(err)) return; // session expirée : redirection, rien d'autre à faire
      setMessage(actionMessage(err.code));
    }
    setConfirmLeave(false);
    setBusy(false);
    await reload(); // l'écran reflète toujours l'état réel après une action, réussie ou refusée
  }

  return (
    <main className="main" id="contenu">
      <div className="page-head">
        <div><h1>Défis collectifs</h1><p>Participation volontaire. Vous pouvez quitter un défi à tout moment.</p></div>
      </div>

      {status === 'loading' && <LoadingCard label="Chargement des défis…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && data.length === 0 && (
        <EmptyState icon="flag" title="Aucun défi proposé pour le moment" text="Les prochains défis apparaîtront ici." />
      )}

      {status === 'ready' && data.length > 0 && (
        <div className="split split--wide">
          <section aria-labelledby="t-list" className="stack">
            <h2 id="t-list" className="sr-only">Liste des défis</h2>
            {data.map((c) => {
              const line = participationLine(c);
              const isSelected = c.challengeId === selectedId;
              return (
                <article key={c.challengeId} className={`card list-item ${isSelected ? 'is-selected' : ''}`}>
                  <button type="button" className="card-select" onClick={() => select(c.challengeId)}
                    aria-pressed={isSelected} aria-controls="detail-defi">
                    <span className="row between"><strong style={{ fontSize: '1rem' }}>{c.title}</strong><StatusBadge kind="challenge" status={c.status} /></span>
                    <span className="cat">{LABELS.category[c.category]} · {formatPeriod(c.startDate, c.endDate)}</span>
                    {line && (line.kind === 'muted'
                      ? <span className="small muted">{line.text}</span>
                      : <StatusBadge kind="participation" status={line.status} label={line.text} />)}
                  </button>
                </article>
              );
            })}
          </section>

          <section className="card card--panel stack" id="detail-defi" ref={detailRef} aria-labelledby="t-detail" aria-live="polite">
            <div ref={messageRef} tabIndex={-1} style={{ outline: 'none' }}><Alert message={message} /></div>
            {selected && (
              <ChallengeDetail c={selected} busy={busy} confirmLeave={confirmLeave}
                onJoin={() => run(() => challenges.join(selected.challengeId),
                  { tone: 'success', title: 'Défi rejoint', text: `Vous participez à « ${selected.title} ». Votre progression apparaîtra dans votre espace.` })}
                onAskLeave={() => setConfirmLeave(true)}
                onCancelLeave={() => setConfirmLeave(false)}
                onLeave={() => run(() => challenges.leave(selected.challengeId),
                  { tone: 'success', title: 'Vous avez quitté le défi', text: 'Vous pourrez le rejoindre de nouveau tant qu’il est ouvert.' })} />
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function ChallengeDetail({ c, busy, confirmLeave, onJoin, onAskLeave, onCancelLeave, onLeave }) {
  const p = c.myParticipation;
  const active = p?.status === 'ACTIVE';
  const canJoin = c.status === 'OPEN' && !active;

  return (
    <>
      <div className="row between"><h2 id="t-detail" style={{ fontSize: '1.5rem' }}>{c.title}</h2><StatusBadge kind="challenge" status={c.status} /></div>
      <dl className="dl">
        <div><dt>Objectif</dt><dd style={{ fontSize: '1.125rem' }}>{formatNumber(c.targetValue)} {c.unit}</dd></div>
        <div><dt>Période</dt><dd>{formatPeriod(c.startDate, c.endDate)}</dd></div>
        <div><dt>Catégorie</dt><dd>{LABELS.category[c.category]}</dd></div>
        {p && p.status !== 'LEFT' && <div><dt>Ma progression</dt><dd>{formatNumber(p.progressValue)} {c.unit}</dd></div>}
      </dl>
      <p>{c.description}</p>

      {canJoin && (
        <button className="btn btn--primary btn--block" type="button" disabled={busy} aria-busy={busy} onClick={onJoin}>
          {p?.status === 'LEFT' ? 'Rejoindre à nouveau' : 'Rejoindre le défi'}
        </button>
      )}
      {active && !confirmLeave && (
        <button className="btn btn--danger btn--block" type="button" disabled={busy} onClick={onAskLeave}>Quitter le défi</button>
      )}
      {active && confirmLeave && (
        <div className="confirm" role="group" aria-labelledby="c-leave">
          <h3 id="c-leave" style={{ margin: 0 }}>Quitter « {c.title} » ?</h3>
          <p className="small muted" style={{ margin: '4px 0 12px' }}>Vous pourrez le rejoindre de nouveau tant qu’il est ouvert.</p>
          <div className="row">
            <button className="btn btn--danger btn--sm" type="button" disabled={busy} onClick={onLeave}>Quitter</button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={onCancelLeave}>Annuler</button>
          </div>
        </div>
      )}
      {c.status === 'UPCOMING' && <p className="small muted">Les inscriptions ouvriront au lancement du défi.</p>}
      {c.status === 'CLOSED' && <p className="small muted">Ce défi est terminé : il reste consultable, mais on ne peut plus le rejoindre.</p>}
      <p className="xs muted">Seule votre progression personnelle est affichée. Aucun classement entre salariés.</p>
    </>
  );
}
