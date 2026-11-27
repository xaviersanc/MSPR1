'use client';
// P3 – Objectifs (KAN-67). Machine à états (RG-GOAL-03 à 07) :
//   ACTIVE ──Suspendre──▶ SUSPENDED      ACTIVE / SUSPENDED ──Clôturer──▶ CLOSED (plus modifiable)
// Les boutons affichés suivent l'état ; le serveur refuse de toute façon une action interdite.
import { useCallback, useEffect, useRef, useState } from 'react';
import { goals } from '@/services/api';
import { useSession } from '@/components/pulse/SessionProvider';
import { useLoad } from '@/components/pulse/useLoad';
import { Alert, EmptyState, Field, LoadingCard, ProgressBar, StatusBadge, fieldA11y } from '@/components/pulse/ui';
import { CATEGORIES, LABELS, UNITS, actionMessage, formatDate, formatNumber, parseDecimal } from '@/components/pulse/labels';

const EMPTY_FORM = { label: '', category: 'ACTIVITE', targetValue: '', unit: 'min/jour' };
const BAR_TONE = { ACTIVE: '', SUSPENDED: 'teal', CLOSED: 'green' };

function validateGoal(form) {
  const errors = {};
  if (!form.label.trim()) errors.label = 'Indiquez un libellé.';
  const target = parseDecimal(form.targetValue);
  if (String(form.targetValue).trim() === '') errors.targetValue = 'Indiquez une valeur cible.';
  else if (!(target > 0)) errors.targetValue = 'Indiquez une valeur supérieure à 0.';
  if (!CATEGORIES.includes(form.category)) errors.category = 'Choisissez une catégorie.';
  if (!UNITS.includes(form.unit)) errors.unit = 'Choisissez une unité.';
  return { errors, value: { label: form.label.trim(), category: form.category, targetValue: target, unit: form.unit } };
}

export default function ObjectifsPage() {
  const { handleAuthError } = useSession();
  const load = useCallback(() => goals.list(), []);
  const { status, data, error, reload } = useLoad(load);
  const [message, setMessage] = useState(null);
  const [editing, setEditing] = useState(null); // null = création, sinon goalId
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);
  const messageRef = useRef(null);

  useEffect(() => { if (message) messageRef.current?.focus(); }, [message]);

  // Exécute une action, affiche le retour (succès ou refus) et recharge la liste.
  async function run(action, success) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage(success);
      await reload();
      return true;
    } catch (err) {
      if (!handleAuthError(err)) setMessage(actionMessage(err.code));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startEdit(goal) {
    setEditing(goal.goalId);
    setForm({ label: goal.label, category: goal.category, targetValue: String(goal.targetValue).replace('.', ','), unit: goal.unit });
    setErrors({});
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.current?.querySelector('input')?.focus();
  }
  function resetForm() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
  }

  async function onSubmit(event) {
    event.preventDefault();
    const { errors: errs, value } = validateGoal(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = editing
      ? await run(() => goals.update(editing, value), { tone: 'success', title: 'Objectif modifié', text: `« ${value.label} » est à jour.` })
      : await run(() => goals.create(value), { tone: 'success', title: 'Objectif créé', text: `« ${value.label} » est ajouté à vos objectifs actifs.` });
    if (ok) resetForm();
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <main className="main" id="contenu">
      <div className="page-head">
        <div><h1>Mes objectifs</h1><p>Fixez-vous un cap, à votre rythme.</p></div>
        <button className="btn btn--primary" type="button" onClick={() => { resetForm(); formRef.current?.scrollIntoView({ behavior: 'smooth' }); formRef.current?.querySelector('input')?.focus(); }}>
          + Nouvel objectif
        </button>
      </div>

      <div ref={messageRef} tabIndex={-1} style={{ outline: 'none', marginBottom: message ? 20 : 0 }}>
        <Alert message={message} />
      </div>

      <div className="split split--wide">
        <section aria-labelledby="t-list" className="stack">
          <h2 id="t-list" className="sr-only">Liste des objectifs</h2>
          {status === 'loading' && <LoadingCard label="Chargement de vos objectifs…" />}
          {status === 'error' && <Alert message={actionMessage(error.code)} />}
          {status === 'ready' && data.length === 0 && (
            <EmptyState title="Aucun objectif pour le moment" text="Fixez-vous un premier cap, même modeste : vous pourrez l’ajuster à tout moment."
              action={<button className="btn btn--primary" type="button" onClick={() => formRef.current?.querySelector('input')?.focus()}>Créer un objectif</button>} />
          )}
          {status === 'ready' && data.map((goal) => (
            <GoalCard key={goal.goalId} goal={goal} busy={busy} onEdit={() => startEdit(goal)}
              onProgress={(value) => run(() => goals.updateProgress(goal.goalId, value),
                { tone: 'success', title: 'Progression mise à jour', text: `${formatNumber(value)} sur ${formatNumber(goal.targetValue)} ${goal.unit}.` })}
              onSuspend={() => run(() => goals.suspend(goal.goalId), { tone: 'success', title: 'Objectif suspendu', text: 'Il reste consultable et peut être clôturé.' })}
              onClose={() => run(() => goals.close(goal.goalId), { tone: 'success', title: 'Objectif clôturé', text: 'Il reste consultable dans votre liste.' })} />
          ))}
        </section>

        <section className="card card--panel" ref={formRef} aria-labelledby="t-form">
          <h2 id="t-form">{editing ? 'Modifier l’objectif' : 'Créer un objectif'}</h2>
          <p className="muted small" style={{ margin: '4px 0 20px' }}>Les champs marqués <span className="req">*</span> sont obligatoires.</p>
          <form onSubmit={onSubmit} noValidate>
            <Field id="g-label" label="Libellé" required error={errors.label}>
              <input className="input" value={form.label} onChange={set('label')} maxLength={200} {...fieldA11y('g-label', errors.label, true)} />
            </Field>
            <Field id="g-cat" label="Catégorie" required error={errors.category}>
              <select className="select" value={form.category} onChange={set('category')} {...fieldA11y('g-cat', errors.category, true)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)}
              </select>
            </Field>
            <div className="form-grid form-grid--2" style={{ marginTop: 16 }}>
              <Field id="g-target" label="Valeur cible" required error={errors.targetValue}>
                <input className="input" inputMode="decimal" value={form.targetValue} onChange={set('targetValue')} {...fieldA11y('g-target', errors.targetValue, true)} />
              </Field>
              <Field id="g-unit" label="Unité" required error={errors.unit}>
                <select className="select" value={form.unit} onChange={set('unit')} {...fieldA11y('g-unit', errors.unit, true)}>
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </Field>
            </div>
            <div className="form-actions">
              <button className="btn btn--primary" type="submit" disabled={busy}>{editing ? 'Enregistrer les modifications' : 'Enregistrer'}</button>
              {editing && <button className="btn btn--ghost" type="button" onClick={resetForm}>Annuler</button>}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

function GoalCard({ goal, busy, onEdit, onProgress, onSuspend, onClose }) {
  const [mode, setMode] = useState(null); // null | 'progress' | 'confirm-close'
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const id = `prog-${goal.goalId}`;
  const isActive = goal.status === 'ACTIVE';

  async function submitProgress(event) {
    event.preventDefault();
    const n = parseDecimal(value);
    if (!(n >= 0)) { setError('Indiquez une valeur positive ou nulle.'); return; }
    if (await onProgress(n)) { setMode(null); setValue(''); setError(null); }
  }

  const dateLine = goal.status === 'CLOSED'
    ? (goal.endDate ? ` · terminé le ${formatDate(goal.endDate)}` : '')
    : (goal.endDate ? ` · jusqu’au ${formatDate(goal.endDate)}` : '');

  return (
    <article className="card list-item" aria-labelledby={`t-${goal.goalId}`}>
      <div className="row between"><h3 id={`t-${goal.goalId}`}>{goal.label}</h3><StatusBadge kind="goal" status={goal.status} /></div>
      <p className="cat">{LABELS.category[goal.category]}{dateLine}</p>
      <div className="progress-meta"><span>{goal.status === 'CLOSED' ? 'Résultat' : 'Progression'}</span><strong>{formatNumber(goal.currentValue)} / {formatNumber(goal.targetValue)} {goal.unit}</strong></div>
      <ProgressBar current={goal.currentValue} target={goal.targetValue} tone={BAR_TONE[goal.status]} label={goal.label} />

      {goal.status === 'CLOSED' && <p className="xs muted">Objectif clôturé : il reste consultable mais n’est plus modifiable.</p>}
      {goal.status === 'SUSPENDED' && <p className="xs muted">Objectif suspendu : il reste consultable et peut être clôturé.</p>}

      {mode === 'progress' && (
        <form className="inline-form" onSubmit={submitProgress} noValidate>
          <Field id={id} label={`Nouvelle valeur (${goal.unit})`} required error={error}>
            <input className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} {...fieldA11y(id, error, true)} />
          </Field>
          <button className="btn btn--primary btn--sm" type="submit" disabled={busy}>Valider</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => { setMode(null); setError(null); }}>Annuler</button>
        </form>
      )}

      {mode === 'confirm-close' && (
        <div className="confirm" role="group" aria-labelledby={`c-${goal.goalId}`}>
          <h4 id={`c-${goal.goalId}`} style={{ margin: 0 }}>Clôturer cet objectif ?</h4>
          <p className="small muted" style={{ margin: '4px 0 12px' }}>Un objectif clôturé reste consultable mais ne pourra plus être modifié.</p>
          <div className="row">
            <button className="btn btn--primary btn--sm" type="button" disabled={busy} onClick={async () => { await onClose(); setMode(null); }}>Clôturer</button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => setMode(null)}>Annuler</button>
          </div>
        </div>
      )}

      {mode === null && goal.status !== 'CLOSED' && (
        <div className="row" style={{ marginTop: 8 }}>
          {isActive && <button className="btn btn--secondary btn--sm" type="button" disabled={busy} onClick={() => setMode('progress')}>Mettre à jour</button>}
          {isActive && <button className="btn btn--ghost btn--sm" type="button" disabled={busy} onClick={onEdit}>Modifier</button>}
          {isActive && <button className="btn btn--ghost btn--sm" type="button" disabled={busy} onClick={onSuspend}>Suspendre</button>}
          <button className="btn btn--ghost btn--sm" type="button" disabled={busy} onClick={() => setMode('confirm-close')}>Clôturer</button>
        </div>
      )}
    </article>
  );
}
