// P2 – Préférences (KAN-66). Valeurs limitées aux listes autorisées (RG-PREF-02 à 05),
// confirmation visible après enregistrement, valeur conservée après rechargement (REC-06).
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { preferences } from '../../api';
import { EspaceScreen } from '../../components/EspaceScreen';
import {
  Alert, Button, Card, ChoiceGroup, DefinitionList, EmptyState, Grid, H2, LoadingCard, P, PageHead, SwitchRow,
} from '../../components/ui';
import { CATEGORIES, FREQUENCES, LABELS, MOMENTS, actionMessage } from '../../lib/labels';
import { useLoad } from '../../session/useLoad';
import { useSession } from '../../session/SessionProvider';
import { colors } from '../../theme';

const SAVED = { tone: 'success', title: 'Préférences enregistrées', text: 'Vos nouveaux réglages sont pris en compte.' };
const options = (codes, labels) => codes.map((c) => ({ value: c, label: labels[c] }));

export default function Preferences() {
  const { identity, handleAuthError } = useSession();
  const load = useCallback(() => preferences.get(), []);
  const { status, data, error, setData } = useLoad(load);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { if (data) setForm(data); }, [data]);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  async function onSubmit() {
    setBusy(true);
    try {
      const saved = await preferences.update({
        themePrioritaire: form.themePrioritaire,
        frequenceRappel: form.frequenceRappel,
        momentPrefere: form.momentPrefere,
        notifications: form.notifications,
        participationDefis: form.participationDefis,
      });
      setData(saved);
      setMessage(SAVED);
    } catch (err) {
      if (!handleAuthError(err)) setMessage(actionMessage(err.code));
    } finally {
      setBusy(false);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }

  return (
    <EspaceScreen scrollRef={scrollRef}>
      <PageHead title="Mes préférences" subtitle="Ces paramètres personnalisent votre expérience PULSE." />

      {status === 'loading' && <LoadingCard label="Chargement de vos préférences…" />}
      {status === 'error' && error.code === 'PREFERENCES_NOT_FOUND' && (
        <EmptyState icon="user" title="Aucune préférence enregistrée"
          text="Vos préférences ne sont pas encore disponibles. Elles apparaîtront ici dès qu’elles seront créées." />
      )}
      {status === 'error' && error.code !== 'PREFERENCES_NOT_FOUND' && <Alert message={actionMessage(error.code)} />}

      {status === 'ready' && form && (
        <>
          <Alert message={message} />
          <Grid columns={2}>
            <Card key="profil" tone="blue">
              <H2 style={{ color: colors.blueStrong }}>Mon profil</H2>
              <P bold style={{ fontSize: 20 }}>{identity.displayName}</P>
              <DefinitionList items={[
                ['Thème prioritaire', LABELS.category[data.themePrioritaire]],
                ['Notifications', data.notifications ? 'Activées' : 'Désactivées'],
                ['Rappel', `${LABELS.frequence[data.frequenceRappel]}${data.frequenceRappel !== 'AUCUN' ? ` · ${LABELS.moment[data.momentPrefere].toLowerCase()}` : ''}`],
                ['Participation aux défis', data.participationDefis ? 'Oui' : 'Non'],
              ]} />
            </Card>

            <Card key="edit">
              <H2>Modifier mes préférences</H2>
              <ChoiceGroup label="Thème prioritaire" options={options(CATEGORIES, LABELS.category)}
                value={form.themePrioritaire} onChange={set('themePrioritaire')} />
              <ChoiceGroup label="Fréquence de rappel" options={options(FREQUENCES, LABELS.frequence)}
                value={form.frequenceRappel} onChange={set('frequenceRappel')} />
              <ChoiceGroup label="Moment préféré" options={options(MOMENTS, LABELS.moment)}
                value={form.momentPrefere} onChange={set('momentPrefere')} />
              <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
                <SwitchRow label="Notifications" value={form.notifications} onChange={set('notifications')} />
                <SwitchRow label="Participer aux défis" value={form.participationDefis} onChange={set('participationDefis')} />
              </View>
              <View style={{ marginTop: 16 }}>
                <Button label={busy ? 'Enregistrement…' : 'Enregistrer les modifications'} onPress={onSubmit} busy={busy} block />
              </View>
            </Card>
          </Grid>
        </>
      )}
    </EspaceScreen>
  );
}
