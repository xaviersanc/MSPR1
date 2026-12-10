// Mon espace (tableau de bord). Aucune donnée propre : résumé des autres écrans.
// Les compteurs sont CALCULÉS à l'affichage (jamais stockés) : voir « Données par page ».
// Chaque bloc est chargé indépendamment (Promise.allSettled) : une donnée indisponible
// n'empêche pas d'afficher les autres (audit du 27/11).
import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { challenges, goals, preferences, progress } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import { Pulse } from '../../components/Motifs';
import {
  Card, Grid, H2, LedgerRow, LoadingCard, P, PageHead, ProgressBar, ProgressMeta, Row, StatusBadge, TextLink,
} from '../../components/ui';
import { LABELS, formatNumber, formatPeriod } from '../../lib/labels';
import { settleDashboard } from '../../lib/dashboard';
import { useLoad } from '../../session/useLoad';
import { useSession } from '../../session/SessionProvider';
import { tones } from '../../theme';

// Phrase d'accueil construite sur les compteurs réels (jamais stockée), sans formule creuse.
function welcomeLine(data) {
  const goalsList = data.goals.value;
  const challengesList = data.challenges.value;
  if (!goalsList && !challengesList) return 'Votre espace personnel : objectifs, défis et progression.';
  const nGoals = goalsList?.filter((g) => g.status === 'ACTIVE').length ?? 0;
  const nChallenges = challengesList?.filter((c) => c.myParticipation?.status === 'ACTIVE').length ?? 0;
  const goalsPart = nGoals === 0 ? 'Aucun objectif en cours' : `${nGoals} objectif${nGoals > 1 ? 's' : ''} en cours`;
  const challengesPart = nChallenges === 0 ? 'aucun défi pour le moment' : `${nChallenges} défi${nChallenges > 1 ? 's' : ''} auquel${nChallenges > 1 ? 's' : ''} vous participez`;
  return `${goalsPart}, ${challengesPart}. Votre espace reste personnel.`;
}

async function loadDashboard() {
  return settleDashboard({
    goals: goals.list(),
    challenges: challenges.list(),
    summary: progress.summary(),
    prefs: preferences.get(),
  });
}

export default function Dashboard() {
  const { identity } = useSession();
  const load = useCallback(async () => {
    const result = await loadDashboard();
    // Une erreur d'authentification sur un bloc = fin de session (comme sur les autres écrans).
    if (result.authError) throw result.authError;
    return result;
  }, []);
  const { status, data } = useLoad(load);
  const firstName = identity.displayName.split(' ')[0];

  return (
    <EspaceScreen>
      <PageHead kicker="Mon espace" title={`Bonjour ${firstName}.`}
        subtitle={status === 'ready' ? welcomeLine(data) : 'Chargement de votre espace…'} />
      {status === 'loading' && <LoadingCard label="Chargement de votre espace…" />}
      {status === 'ready' && <Content data={data} />}
    </EspaceScreen>
  );
}

const UNAVAILABLE = 'Indisponible pour le moment';

function Content({ data }) {
  const goalsList = data.goals.value;
  const challengesList = data.challenges.value;
  const activeGoals = goalsList?.filter((g) => g.status === 'ACTIVE') ?? [];
  const activeChallenges = challengesList?.filter((c) => c.myParticipation?.status === 'ACTIVE') ?? [];
  const streak = data.summary.value?.metrics.find((m) => m.metricType === 'STREAK_DAYS');
  const p = data.prefs.value;

  // Chaque ligne du registre : un grand chiffre (ou une phrase courte) et son unité.
  const goalsRow = goalsList ? [String(activeGoals.length), activeGoals.length > 1 ? 'actifs' : 'actif'] : [UNAVAILABLE];
  const challengesRow = challengesList ? [String(activeChallenges.length), activeChallenges.length > 1 ? 'participations' : 'participation'] : [UNAVAILABLE];
  let progressRow = [UNAVAILABLE];
  if (data.summary.ok) progressRow = streak ? [formatNumber(streak.value), streak.unit] : ['Pas encore de suivi'];
  let prefsRow = [UNAVAILABLE];
  if (data.prefs.ok) {
    prefsRow = p
      ? [LABELS.category[p.themePrioritaire], `rappels ${p.frequenceRappel === 'AUCUN' ? 'désactivés' : `le ${LABELS.moment[p.momentPrefere].toLowerCase()}`}`]
      : ['À définir'];
  }
  const long = (row) => row.length === 1 || row[0].length > 4;

  return (
    <>
      <Grid columns={2}>
        <View key="goals" style={{ gap: 14 }}>
          <Row between>
            <H2>Mes objectifs en cours</H2>
            <TextLink label="Tout voir" accessibilityLabel="Tout voir : mes objectifs" onPress={() => router.navigate('/espace/objectifs')} />
          </Row>
          {!goalsList && <P size="sm" muted>Vos objectifs ne peuvent pas être affichés pour le moment.</P>}
          {goalsList && activeGoals.length === 0 && (
            <P size="sm" muted>Aucun objectif actif pour le moment.{' '}
              <TextLink label="Créer un objectif" onPress={() => router.navigate('/espace/objectifs')} />
            </P>
          )}
          {activeGoals.map((g) => (
            <View key={g.goalId} style={{ gap: 6 }}>
              <ProgressMeta left={<P bold>{g.label}</P>} right={`${formatNumber(g.currentValue)} / ${formatNumber(g.targetValue)} ${g.unit}`} />
              <ProgressBar current={g.currentValue} target={g.targetValue} label={g.label} />
            </View>
          ))}
          <Pulse style={{ marginTop: 8 }} />
        </View>

        <View key="ledger" style={{ borderTopWidth: 2, borderTopColor: tones.navy.decor }}>
          <LedgerRow label="Objectifs" value={goalsRow[0]} unit={goalsRow[1]} small={long(goalsRow)} link="Voir →" onPress={() => router.navigate('/espace/objectifs')} />
          <LedgerRow label="Défis" value={challengesRow[0]} unit={challengesRow[1]} small={long(challengesRow)} link="Découvrir →" onPress={() => router.navigate('/espace/defis')} />
          <LedgerRow label="Suivi" value={progressRow[0]} unit={progressRow[1]} small={long(progressRow)} link="Ma progression →" onPress={() => router.navigate('/espace/progression')} />
          <LedgerRow label="Préférences" value={prefsRow[0]} unit={prefsRow[1]} small link="Modifier →" onPress={() => router.navigate('/espace/preferences')} />
        </View>
      </Grid>

      <View style={{ gap: 12 }}>
        <H2>Mes défis en cours</H2>
        {!challengesList && <P size="sm" muted>Vos défis ne peuvent pas être affichés pour le moment.</P>}
        {challengesList && activeChallenges.length === 0 && (
          <P size="sm" muted>Vous ne participez à aucun défi pour le moment.{' '}
            <TextLink label="Découvrir les défis" onPress={() => router.navigate('/espace/defis')} />
          </P>
        )}
        <Grid columns={2}>
          {activeChallenges.map((c) => (
            <Card key={c.challengeId} raised>
              <StatusBadge kind="challenge" status={c.status} />
              <H2>{c.title}</H2>
              <P size="sm" muted style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{LABELS.category[c.category]} · {formatPeriod(c.startDate, c.endDate)}</P>
              <P style={{ fontSize: 40, lineHeight: 44, fontWeight: '600', color: tones.teal.text }}>
                {formatNumber(c.myParticipation.progressValue)} <P size="sm" muted>{c.unit}</P>
              </P>
              <P size="xs" muted>Votre progression personnelle. Aucun classement entre salariés.</P>
            </Card>
          ))}
        </Grid>
      </View>
    </>
  );
}
