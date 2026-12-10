// P5 – Progression (KAN-69). Synthèse STRICTEMENT personnelle (RG-PROG-01), sans classement
// (RG-PROG-04). Un indicateur absent donne un état vide, jamais une erreur (RG-PROG-03).
// REC-10 attend aussi : objectifs CLOSED, participations LEFT et COMPLETED → affichés ici.
import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { progress } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import { Icon } from '../../components/Icon';
import {
  Alert, Card, EmptyState, Grid, H2, H3, LoadingCard, P, PageHead, ProgressBar, ProgressMeta, Row, StatusBadge, TextLink,
} from '../../components/ui';
import { LABELS, actionMessage, formatNumber, formatPeriod, percent } from '../../lib/labels';
import { useLoad } from '../../session/useLoad';
import { colors, fonts, tones } from '../../theme';

// Indicateurs affichés en état vide s'ils manquent (cas de démo : Alex n'en a aucun).
const OPTIONAL_METRICS = [
  { type: 'WELLBEING_CHECKINS', title: 'Check-ins bien-être', icon: 'minus',
    empty: 'Pas encore de donnée cette semaine. Elle apparaîtra ici dès votre premier check-in.' },
  { type: 'HYDRATION_DAYS', title: 'Jours d’hydratation', icon: 'drop',
    empty: 'Rien à afficher pour l’instant.', action: { label: 'Créer un objectif hydratation', href: '/espace/objectifs' } },
];

export default function Progression() {
  const load = useCallback(() => progress.summary(), []);
  const { status, data, error } = useLoad(load);
  const period = status === 'ready' && data.period ? `Semaine du ${formatPeriod(data.period.start, data.period.end)} · ` : '';

  return (
    <EspaceScreen>
      <PageHead title="Ma progression" subtitle={`${period}synthèse personnelle, sans comparaison.`} />
      {status === 'loading' && <LoadingCard label="Chargement de votre progression…" />}
      {status === 'error' && <Alert message={actionMessage(error.code)} />}
      {status === 'ready' && <Summary data={data} />}
    </EspaceScreen>
  );
}

// Chiffre du registre : filet d'encre, intitulé en capitales, grand chiffre en serif (plus de cartes colorées).
function Kpi({ label, value }) {
  return (
    <View accessible accessibilityLabel={`${label} : ${value}`}
      style={{ borderTopWidth: 2, borderTopColor: colors.navy, paddingTop: 10, gap: 2 }}>
      <P size="xs" bold style={{ textTransform: 'uppercase', letterSpacing: 1.4 }}>{label}</P>
      <P style={{ fontFamily: fonts.serif, fontSize: 34, lineHeight: 40, fontWeight: '600' }}>{value}</P>
    </View>
  );
}

function Summary({ data }) {
  const metric = (type) => data.metrics.find((m) => m.metricType === type);
  const show = (m) => (m ? `${formatNumber(m.value)} ${m.unit}` : '—');

  return (
    <>
      <Grid columns={4} minWidth={1024}>
        <Kpi key="a" label="Jours actifs" value={show(metric('WEEKLY_ACTIVE_DAYS'))} />
        <Kpi key="s" label="Série en cours" value={show(metric('STREAK_DAYS'))} />
        <Kpi key="g" label="Objectifs actifs" value={String(data.counts.activeGoals)} />
        <Kpi key="d" label="Défis actifs" value={String(data.counts.activeParticipations)} />
      </Grid>

      <Grid columns={2}>
        <Card key="goals">
          <H2>Mes objectifs</H2>
          {data.goals.length === 0 && (
            <P size="sm" muted>Aucun objectif pour le moment.{' '}
              <TextLink label="Créer un objectif" onPress={() => router.navigate('/espace/objectifs')} />
            </P>
          )}
          {data.goals.map((g) => (
            <View key={g.goalId} style={{ gap: 6 }}>
              <ProgressMeta
                left={<Row><P size="sm">{g.label}</P><StatusBadge kind="goal" status={g.status} /></Row>}
                right={<P size="sm" bold style={{ color: colors.tealStrong }}>{percent(g.currentValue, g.targetValue)} %</P>} />
              <ProgressBar current={g.currentValue} target={g.targetValue} tone={g.status === 'CLOSED' ? 'green' : 'teal'} label={g.label} />
            </View>
          ))}
        </Card>

        <Card key="participations">
          <H2>Mes participations</H2>
          {data.participations.length === 0 && (
            <P size="sm" muted>Aucune participation pour le moment.{' '}
              <TextLink label="Découvrir les défis" onPress={() => router.navigate('/espace/defis')} />
            </P>
          )}
          {data.participations.map((p) => (
            <Row key={p.participationId} between wrap={false} style={{ alignItems: 'flex-start' }}>
              <View style={{ flexShrink: 1 }}>
                <P bold>{p.title}</P>
                <P size="sm" muted>{LABELS.category[p.category] ?? ''}</P>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <StatusBadge kind="participation" status={p.status} />
                <P size="sm">{formatNumber(p.progressValue)} {p.unit}</P>
              </View>
            </Row>
          ))}
          <P size="xs" muted>Aucun classement entre salariés.</P>
        </Card>
      </Grid>

      <H2>Autres indicateurs</H2>
      <Grid columns={2}>
        {OPTIONAL_METRICS.map((def) => {
          const m = metric(def.type);
          if (!m) {
            return (
              <EmptyState key={def.type} inline icon={def.icon} title={def.title} text={def.empty}
                action={def.action ? <TextLink label={def.action.label} onPress={() => router.navigate(def.action.href)} /> : null} />
            );
          }
          return (
            <Card key={def.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name={def.icon} size={28} color={colors.teal} />
              <View><H3>{def.title}</H3><P bold style={{ fontSize: 20, color: tones.teal.text }}>{show(m)}</P></View>
            </Card>
          );
        })}
      </Grid>
    </>
  );
}
