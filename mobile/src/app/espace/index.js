// Mon espace (tableau de bord). Aucune donnée propre : résumé des autres écrans.
// Les compteurs sont CALCULÉS à l'affichage (jamais stockés) : voir « Données par page ».
// Chaque bloc est chargé indépendamment (Promise.allSettled) : une donnée indisponible
// n'empêche pas d'afficher les autres (audit du 27/11).
import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { challenges, goals, preferences, progress } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import {
  Card, Grid, H2, H3, LinkCard, LoadingCard, P, PageHead, ProgressBar, ProgressMeta, Row, StatusBadge, TextLink,
} from '../../components/ui';
import { LABELS, formatNumber, formatPeriod } from '../../lib/labels';
import { settleDashboard } from '../../lib/dashboard';
import { useLoad } from '../../session/useLoad';
import { useSession } from '../../session/SessionProvider';
import { tones } from '../../theme';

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
      <PageHead title={`Bonjour ${firstName}`} subtitle="Voici un aperçu de votre espace personnel." />
      {status === 'loading' && <LoadingCard label="Chargement de votre espace…" />}
      {status === 'ready' && <Content data={data} />}
    </EspaceScreen>
  );
}

const UNAVAILABLE = 'Indisponible pour le moment';

function Kpi({ tone, title, value, link, href }) {
  return (
    <LinkCard tone={tone} onPress={() => router.navigate(href)} accessibilityLabel={`${title} : ${value}. ${link}`}>
      <H3>{title}</H3>
      <P bold style={{ fontSize: 22, color: tones[tone].text }}>{value}</P>
      <P size="sm" bold style={{ color: tones[tone].text }}>{link}</P>
    </LinkCard>
  );
}

function Content({ data }) {
  const goalsList = data.goals.value;
  const challengesList = data.challenges.value;
  const activeGoals = goalsList?.filter((g) => g.status === 'ACTIVE') ?? [];
  const activeChallenges = challengesList?.filter((c) => c.myParticipation?.status === 'ACTIVE') ?? [];
  const streak = data.summary.value?.metrics.find((m) => m.metricType === 'STREAK_DAYS');
  const p = data.prefs.value;

  const goalsKpi = goalsList ? `${activeGoals.length} ${activeGoals.length > 1 ? 'actifs' : 'actif'}` : UNAVAILABLE;
  const challengesKpi = challengesList
    ? `${activeChallenges.length} participation${activeChallenges.length > 1 ? 's actives' : ' active'}`
    : UNAVAILABLE;
  let progressKpi = UNAVAILABLE;
  if (data.summary.ok) progressKpi = streak ? `${formatNumber(streak.value)} ${streak.unit} de suivi` : 'Pas encore de suivi';
  let prefsKpi = UNAVAILABLE;
  if (data.prefs.ok) {
    prefsKpi = p
      ? `${LABELS.category[p.themePrioritaire]} · rappels ${p.frequenceRappel === 'AUCUN' ? 'désactivés' : `le ${LABELS.moment[p.momentPrefere].toLowerCase()}`}`
      : 'À définir';
  }

  return (
    <>
      <Grid columns={4} minWidth={1024}>
        <Kpi key="o" tone="blue" title="Objectifs" value={goalsKpi} link="Voir mes objectifs →" href="/espace/objectifs" />
        <Kpi key="d" tone="teal" title="Défis" value={challengesKpi} link="Découvrir les défis →" href="/espace/defis" />
        <Kpi key="p" tone="green" title="Progression" value={progressKpi} link="Voir ma progression →" href="/espace/progression" />
        <Kpi key="f" tone="navy" title="Préférences" value={prefsKpi} link="Modifier mes préférences →" href="/espace/preferences" />
      </Grid>

      <Grid columns={2}>
        <Card key="goals">
          <Row between>
            <H2>Mes objectifs en cours</H2>
            <TextLink label="Tout voir" accessibilityLabel="Voir tous mes objectifs" onPress={() => router.navigate('/espace/objectifs')} />
          </Row>
          {!goalsList && <P size="sm" muted>Vos objectifs ne peuvent pas être affichés pour le moment.</P>}
          {goalsList && activeGoals.length === 0 && (
            <P size="sm" muted>Aucun objectif actif pour le moment.{' '}
              <TextLink label="Créer un objectif" onPress={() => router.navigate('/espace/objectifs')} />
            </P>
          )}
          {activeGoals.map((g) => (
            <View key={g.goalId} style={{ gap: 6 }}>
              <ProgressMeta left={<P size="sm" bold>{g.label}</P>} right={`${formatNumber(g.currentValue)} / ${formatNumber(g.targetValue)} ${g.unit}`} />
              <ProgressBar current={g.currentValue} target={g.targetValue} label={g.label} />
            </View>
          ))}
        </Card>

        <Card key="challenges">
          <H2>Mes défis en cours</H2>
          {!challengesList && <P size="sm" muted>Vos défis ne peuvent pas être affichés pour le moment.</P>}
          {challengesList && activeChallenges.length === 0 && (
            <P size="sm" muted>Vous ne participez à aucun défi pour le moment.{' '}
              <TextLink label="Découvrir les défis" onPress={() => router.navigate('/espace/defis')} />
            </P>
          )}
          {activeChallenges.map((c) => (
            <View key={c.challengeId} style={{ gap: 4 }}>
              <Row between><P bold>{c.title}</P><StatusBadge kind="challenge" status={c.status} /></Row>
              <P size="sm" muted>{LABELS.category[c.category]} · {formatPeriod(c.startDate, c.endDate)}</P>
              <P bold style={{ fontSize: 20, color: tones.teal.text }}>{formatNumber(c.myParticipation.progressValue)} {c.unit}</P>
            </View>
          ))}
          <P size="xs" muted>Votre progression personnelle. Aucun classement entre salariés.</P>
        </Card>
      </Grid>
    </>
  );
}
