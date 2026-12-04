// P3 – Objectifs (KAN-67). Machine à états (RG-GOAL-03 à 07) :
//   ACTIVE ──Suspendre──▶ SUSPENDED      ACTIVE / SUSPENDED ──Clôturer──▶ CLOSED (plus modifiable)
// Les boutons affichés suivent l'état ; le serveur refuse de toute façon une action interdite.
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { goals } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import {
  Alert, Button, Card, ChoiceGroup, Confirm, EmptyState, Field, H2, H3, Input, LoadingCard, P, PageHead, ProgressBar,
  ProgressMeta, Row, StatusBadge, useLayout,
} from '../../components/ui';
import { LABELS, CATEGORIES, UNITS, actionMessage, formatDate, formatNumber, parseDecimal } from '../../lib/labels';
import { validateGoal } from '../../lib/goals';
import { useLoad } from '../../session/useLoad';
import { useSession } from '../../session/SessionProvider';

const EMPTY_FORM = { label: '', category: 'ACTIVITE', targetValue: '', unit: 'min/jour' };
const BAR_TONE = { ACTIVE: 'teal', SUSPENDED: 'orange', CLOSED: 'green' };
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: LABELS.category[c] }));
const UNIT_OPTIONS = UNITS.map((u) => ({ value: u, label: u }));

export default function Objectifs() {
  const { handleAuthError } = useSession();
  const { isDesktop } = useLayout();
  const load = useCallback(() => goals.list(), []);
  const { status, data, error, reload } = useLoad(load);
  const [message, setMessage] = useState(null);
  const [editing, setEditing] = useState(null); // null = création, sinon goalId
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const scrollRef = useRef(null);
  const labelRef = useRef(null);

  const formVisible = isDesktop || showForm || editing !== null;
  const scrollTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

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
      scrollTop();
    }
  }

  function openForm(goal) {
    if (goal) {
      setEditing(goal.goalId);
      setForm({ label: goal.label, category: goal.category, targetValue: String(goal.targetValue).replace('.', ','), unit: goal.unit });
    } else {
      setEditing(null);
      setForm(EMPTY_FORM);
    }
    setErrors({});
    setShowForm(true);
    scrollTop();
    setTimeout(() => labelRef.current?.focus(), 300);
  }
  function resetForm() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowForm(false);
  }

  async function onSubmit() {
    const { errors: errs, value } = validateGoal(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = editing
      ? await run(() => goals.update(editing, value), { tone: 'success', title: 'Objectif modifié', text: `« ${value.label} » est à jour.` })
      : await run(() => goals.create(value), { tone: 'success', title: 'Objectif créé', text: `« ${value.label} » est ajouté à vos objectifs actifs.` });
    if (ok) resetForm();
  }

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const formCard = formVisible && (
    <Card key="form">
      <H2>{editing ? 'Modifier l’objectif' : 'Créer un objectif'}</H2>
      <P muted size="sm">Les champs marqués * sont obligatoires.</P>
      <Field label="Libellé" required error={errors.label}>
        <Input ref={labelRef} label="Libellé" required error={errors.label} value={form.label} onChangeText={set('label')} maxLength={200} />
      </Field>
      <ChoiceGroup label="Catégorie" required error={errors.category} options={CATEGORY_OPTIONS} value={form.category} onChange={set('category')} />
      <Field label="Valeur cible" required error={errors.targetValue}>
        <Input label="Valeur cible" required error={errors.targetValue} value={form.targetValue} onChangeText={set('targetValue')}
          keyboardType="decimal-pad" inputMode="decimal" />
      </Field>
      <ChoiceGroup label="Unité" required error={errors.unit} options={UNIT_OPTIONS} value={form.unit} onChange={set('unit')} />
      <Row style={{ marginTop: 16 }}>
        <Button label={editing ? 'Enregistrer les modifications' : 'Enregistrer'} onPress={onSubmit} busy={busy} />
        {(editing || !isDesktop) && <Button label="Annuler" variant="ghost" onPress={resetForm} />}
      </Row>
    </Card>
  );

  const list = (
    <View key="list" style={{ gap: 16 }}>
      {status === 'loading' && <LoadingCard label="Chargement de vos objectifs…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && data.length === 0 && (
        <EmptyState title="Aucun objectif pour le moment" text="Fixez-vous un premier cap, même modeste : vous pourrez l’ajuster à tout moment."
          action={<View style={{ marginTop: 8 }}><Button label="Créer un objectif" onPress={() => openForm(null)} /></View>} />
      )}
      {status === 'ready' && data.map((goal) => (
        <GoalCard key={goal.goalId} goal={goal} busy={busy} onEdit={() => openForm(goal)}
          onProgress={(value) => run(() => goals.updateProgress(goal.goalId, value),
            { tone: 'success', title: 'Progression mise à jour', text: `${formatNumber(value)} sur ${formatNumber(goal.targetValue)} ${goal.unit}.` })}
          onSuspend={() => run(() => goals.suspend(goal.goalId), { tone: 'success', title: 'Objectif suspendu', text: 'Il reste consultable et peut être clôturé.' })}
          onClose={() => run(() => goals.close(goal.goalId), { tone: 'success', title: 'Objectif clôturé', text: 'Il reste consultable dans votre liste.' })} />
      ))}
    </View>
  );

  return (
    <EspaceScreen scrollRef={scrollRef}>
      <PageHead title="Mes objectifs" subtitle="Fixez-vous un cap, à votre rythme."
        action={!isDesktop && !formVisible ? <Button label="+ Nouvel objectif" onPress={() => openForm(null)} /> : null} />
      <Alert message={message} />
      {isDesktop ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 3 }}>{list}</View>
          <View style={{ flex: 2 }}>{formCard}</View>
        </View>
      ) : (
        <>
          {formCard}
          {list}
        </>
      )}
    </EspaceScreen>
  );
}

function GoalCard({ goal, busy, onEdit, onProgress, onSuspend, onClose }) {
  const [mode, setMode] = useState(null); // null | 'progress' | 'confirm-close'
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const isActive = goal.status === 'ACTIVE';

  async function submitProgress() {
    const n = parseDecimal(value);
    if (!(n >= 0)) { setError('Indiquez une valeur positive ou nulle.'); return; }
    if (await onProgress(n)) { setMode(null); setValue(''); setError(null); }
  }

  const dateLine = goal.status === 'CLOSED'
    ? (goal.endDate ? ` · terminé le ${formatDate(goal.endDate)}` : '')
    : (goal.endDate ? ` · jusqu’au ${formatDate(goal.endDate)}` : '');

  return (
    <Card>
      <Row between wrap={false}>
        <View style={{ flexShrink: 1 }}><H3>{goal.label}</H3></View>
        <StatusBadge kind="goal" status={goal.status} />
      </Row>
      <P size="sm" muted>{LABELS.category[goal.category]}{dateLine}</P>
      <ProgressMeta left={goal.status === 'CLOSED' ? 'Résultat' : 'Progression'}
        right={`${formatNumber(goal.currentValue)} / ${formatNumber(goal.targetValue)} ${goal.unit}`} />
      <ProgressBar current={goal.currentValue} target={goal.targetValue} tone={BAR_TONE[goal.status]} label={goal.label} />

      {goal.status === 'CLOSED' && <P size="xs" muted>Objectif clôturé : il reste consultable mais n’est plus modifiable.</P>}
      {goal.status === 'SUSPENDED' && <P size="xs" muted>Objectif suspendu : il reste consultable et peut être clôturé.</P>}

      {mode === 'progress' && (
        <View style={{ gap: 8 }}>
          <Field label={`Nouvelle valeur (${goal.unit})`} required error={error}>
            <Input label={`Nouvelle valeur (${goal.unit})`} required error={error} value={value} onChangeText={setValue}
              keyboardType="decimal-pad" inputMode="decimal" autoFocus onSubmitEditing={submitProgress} />
          </Field>
          <Row>
            <Button label="Valider" size="sm" onPress={submitProgress} busy={busy} />
            <Button label="Annuler" variant="ghost" size="sm" onPress={() => { setMode(null); setError(null); }} />
          </Row>
        </View>
      )}

      {mode === 'confirm-close' && (
        <Confirm title="Clôturer cet objectif ?" text="Un objectif clôturé reste consultable mais ne pourra plus être modifié."
          confirmLabel="Clôturer" busy={busy} onConfirm={async () => { await onClose(); setMode(null); }} onCancel={() => setMode(null)} />
      )}

      {mode === null && goal.status !== 'CLOSED' && (
        <Row>
          {isActive && <Button label="Mettre à jour" variant="secondary" size="sm" disabled={busy} onPress={() => setMode('progress')}
            accessibilityLabel={`Mettre à jour la progression de ${goal.label}`} />}
          {isActive && <Button label="Modifier" variant="ghost" size="sm" disabled={busy} onPress={onEdit}
            accessibilityLabel={`Modifier ${goal.label}`} />}
          {isActive && <Button label="Suspendre" variant="ghost" size="sm" disabled={busy} onPress={onSuspend}
            accessibilityLabel={`Suspendre ${goal.label}`} />}
          <Button label="Clôturer" variant="ghost" size="sm" disabled={busy} onPress={() => setMode('confirm-close')}
            accessibilityLabel={`Clôturer ${goal.label}`} />
        </Row>
      )}
    </Card>
  );
}
