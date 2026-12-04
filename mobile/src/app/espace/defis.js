// P4 – Défis (KAN-68). Le STATUT enregistré du défi fait foi (jamais les dates, qui sont passées).
// Action proposée selon le statut et la participation la plus récente de la personne :
//   OPEN + aucune participation active → « Rejoindre » (ou « Rejoindre à nouveau » après LEFT)
//   participation ACTIVE              → « Quitter le défi » (avec confirmation)
//   UPCOMING / CLOSED                  → aucune inscription possible (consultation seule)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { challenges } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import {
  Alert, Button, Card, Confirm, DefinitionList, EmptyState, H2, LoadingCard, P, PageHead, Row, StatusBadge, useLayout,
} from '../../components/ui';
import { LABELS, actionMessage, formatNumber, formatPeriod } from '../../lib/labels';
import { useLoad } from '../../session/useLoad';
import { useSession } from '../../session/SessionProvider';
import { radius } from '../../theme';

function participationLine(c) {
  const p = c.myParticipation;
  if (p?.status === 'ACTIVE') return { kind: 'participation', status: 'ACTIVE', text: 'Vous participez' };
  if (p?.status === 'COMPLETED') return { kind: 'participation', status: 'COMPLETED', text: 'Vous l’avez complété' };
  if (p?.status === 'LEFT') return { kind: 'muted', text: 'Vous avez quitté ce défi.' };
  if (c.status === 'UPCOMING') return { kind: 'muted', text: 'Les inscriptions ouvriront au lancement du défi.' };
  return null;
}

export default function Defis() {
  const { handleAuthError } = useSession();
  const { isDesktop } = useLayout();
  const load = useCallback(() => challenges.list(), []);
  const { status, data, error, reload } = useLoad(load);
  const [selectedId, setSelectedId] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  // Grand écran : le premier défi ouvert sans participation active est affiché d'office.
  useEffect(() => {
    if (isDesktop && data && !selectedId) {
      const first = data.find((c) => c.status === 'OPEN' && c.myParticipation?.status !== 'ACTIVE') ?? data[0];
      setSelectedId(first?.challengeId ?? null);
    }
  }, [data, selectedId, isDesktop]);

  const selected = data?.find((c) => c.challengeId === selectedId) ?? null;

  function select(id) {
    setSelectedId(id);
    setConfirmLeave(false);
    setMessage(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  async function run(action, success) {
    setBusy(true);
    setMessage(null);
    let result = success;
    try {
      await action();
    } catch (err) {
      if (handleAuthError(err)) return; // fin de session : retour à la connexion
      result = actionMessage(err.code);
    }
    // L'écran reflète toujours l'état réel après une action, réussie ou refusée : on recharge
    // AVANT d'afficher le message, pour que bouton et message soient cohérents.
    await reload();
    setConfirmLeave(false);
    setBusy(false);
    setMessage(result);
  }

  const detail = selected && (
    <Card key="detail" style={{ gap: 16 }}>
      <Alert message={message} />
      <ChallengeDetail c={selected} busy={busy} confirmLeave={confirmLeave}
        onJoin={() => run(() => challenges.join(selected.challengeId),
          { tone: 'success', title: 'Défi rejoint', text: `Vous participez à « ${selected.title} ». Votre progression apparaîtra dans votre espace.` })}
        onAskLeave={() => setConfirmLeave(true)}
        onCancelLeave={() => setConfirmLeave(false)}
        onLeave={() => run(() => challenges.leave(selected.challengeId),
          { tone: 'success', title: 'Vous avez quitté le défi', text: 'Vous pourrez le rejoindre de nouveau tant qu’il est ouvert.' })} />
      {!isDesktop && <Button label="Retour à la liste des défis" variant="ghost" onPress={() => select(null)} />}
    </Card>
  );

  const list = status === 'ready' && (
    <View key="list" style={{ gap: 12 }}>
      {data.map((c) => {
        const line = participationLine(c);
        const isSelected = c.challengeId === selectedId;
        return (
          <Pressable key={c.challengeId} onPress={() => select(c.challengeId)} accessibilityRole="button"
            aria-pressed={isSelected}
            accessibilityLabel={`${c.title}, ${LABELS.challengeStatus[c.status]}${line ? `, ${line.text}` : ''}${isSelected ? ', affiché' : ''}`}
            accessibilityHint="Affiche le détail du défi"
            style={({ hovered }) => [{ borderRadius: radius.md }, hovered && { opacity: 0.9 }]}>
            <Card selected={isSelected}>
              <Row between wrap={false}>
                <View style={{ flexShrink: 1 }}><P bold>{c.title}</P></View>
                <StatusBadge kind="challenge" status={c.status} />
              </Row>
              <P size="sm" muted>{LABELS.category[c.category]} · {formatPeriod(c.startDate, c.endDate)}</P>
              {line && (line.kind === 'muted'
                ? <P size="sm" muted>{line.text}</P>
                : <StatusBadge kind="participation" status={line.status} label={line.text} />)}
            </Card>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <EspaceScreen scrollRef={scrollRef}>
      <PageHead title="Défis collectifs" subtitle="Participation volontaire. Vous pouvez quitter un défi à tout moment." />
      {status === 'loading' && <LoadingCard label="Chargement des défis…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && data.length === 0 && (
        <EmptyState icon="flag" title="Aucun défi proposé pour le moment" text="Les prochains défis apparaîtront ici." />
      )}
      {status === 'ready' && data.length > 0 && (isDesktop ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 3 }}>{list}</View>
          <View style={{ flex: 2 }}>{detail}</View>
        </View>
      ) : (selected ? detail : list))}
    </EspaceScreen>
  );
}

function ChallengeDetail({ c, busy, confirmLeave, onJoin, onAskLeave, onCancelLeave, onLeave }) {
  const p = c.myParticipation;
  const active = p?.status === 'ACTIVE';
  const canJoin = c.status === 'OPEN' && !active;

  return (
    <>
      <Row between wrap={false}>
        <View style={{ flexShrink: 1 }}><H2 style={{ fontSize: 24 }}>{c.title}</H2></View>
        <StatusBadge kind="challenge" status={c.status} />
      </Row>
      <DefinitionList items={[
        ['Objectif', `${formatNumber(c.targetValue)} ${c.unit}`],
        ['Période', formatPeriod(c.startDate, c.endDate)],
        ['Catégorie', LABELS.category[c.category]],
        p && p.status !== 'LEFT' ? ['Ma progression', `${formatNumber(p.progressValue)} ${c.unit}`] : null,
      ]} />
      <P>{c.description}</P>

      {canJoin && (
        <Button label={p?.status === 'LEFT' ? 'Rejoindre à nouveau' : 'Rejoindre le défi'} onPress={onJoin} busy={busy} block
          accessibilityLabel={`${p?.status === 'LEFT' ? 'Rejoindre à nouveau' : 'Rejoindre'} le défi ${c.title}`} />
      )}
      {active && !confirmLeave && (
        <Button label="Quitter le défi" variant="danger" onPress={onAskLeave} disabled={busy} block
          accessibilityLabel={`Quitter le défi ${c.title}`} />
      )}
      {active && confirmLeave && (
        <Confirm title={`Quitter « ${c.title} » ?`} text="Vous pourrez le rejoindre de nouveau tant qu’il est ouvert."
          confirmLabel="Quitter" danger busy={busy} onConfirm={onLeave} onCancel={onCancelLeave} />
      )}
      {c.status === 'UPCOMING' && <P size="sm" muted>Les inscriptions ouvriront au lancement du défi.</P>}
      {c.status === 'CLOSED' && <P size="sm" muted>Ce défi est terminé : il reste consultable, mais on ne peut plus le rejoindre.</P>}
      <P size="xs" muted>Seule votre progression personnelle est affichée. Aucun classement entre salariés.</P>
    </>
  );
}
