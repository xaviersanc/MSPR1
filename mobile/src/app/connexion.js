// P1 – Connexion (KAN-64). Messages distincts pour 401, 403 et 503 (RG-AUTH-06) ; champ vide
// signalé sous le champ (400) ; le message 401 ne révèle jamais si le compte existe.
// Retour imposé par le serveur : « Session expirée » ou « Compte désactivé » (reason).
// Connexion réussie : une courte animation (~1,6 s, supprimée si « réduire les animations ») précède la
// redirection. Le drapeau `hold` retient la redirection dès le clic et se relâche en cas d'échec.
import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, View } from 'react-native';
import { Pulse } from '../components/Motifs';
import { WelcomeMark } from '../components/WelcomeMark';
import { Alert, Button, Field, H1, H2, Input, Kicker, P, PrivacyNote, Screen, useLayout } from '../components/ui';
import { LOGIN_MESSAGES, loginMessage } from '../lib/labels';
import { homeFor } from '../session/routing';
import { useSession } from '../session/SessionProvider';
import { colors, hardShadow, space } from '../theme';

const REASON_MESSAGES = {
  session: LOGIN_MESSAGES.SESSION_EXPIRED,
  desactive: LOGIN_MESSAGES.AUTH_ACCOUNT_DISABLED,
};

export default function Connexion() {
  const { status, identity, reason, login, clearReason } = useSession();
  const [hold, setHold] = useState(false);          // retient la redirection le temps de l'animation
  const [welcome, setWelcome] = useState(false);
  const { isTablet } = useLayout();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef(null);

  // Déjà connecté : on ouvre l'espace du rôle retourné par le serveur.
  if (status === 'signedIn' && !hold) return <Redirect href={homeFor(identity)} />;

  const shown = message ?? REASON_MESSAGES[reason] ?? null;

  async function onSubmit() {
    const next = {};
    if (!email.trim()) next.email = 'Saisissez votre adresse e-mail.';
    if (!password) next.password = 'Saisissez votre mot de passe.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setHold(true);
    setMessage(null);
    clearReason();
    try {
      await login(email.trim(), password); // la session change : l'animation puis la redirection suivent
      setWelcome(true);
    } catch (err) {
      setHold(false);
      setPassword(''); // on ne garde jamais un mot de passe refusé dans le champ
      if (err.code === 'AUTH_BAD_REQUEST') {
        setErrors({ email: 'Vérifiez votre adresse e-mail.', password: 'Vérifiez votre mot de passe.' });
      } else {
        setMessage(loginMessage(err.code));
      }
      setBusy(false);
    }
  }

  const firstName = identity?.displayName?.split(' ')[0] ?? '';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={[{ marginTop: isTablet ? space[8] : space[2], borderWidth: 2, borderColor: colors.navy, backgroundColor: colors.page },
          hardShadow(8, 'rgba(30,27,22,0.18)'), { flexDirection: isTablet ? 'row' : 'column' }]}>
          <View style={{ flex: isTablet ? 1.05 : undefined, backgroundColor: colors.subtle, padding: isTablet ? space[10] : space[5], gap: space[3],
            justifyContent: 'center', borderRightWidth: isTablet ? 2 : 0, borderRightColor: colors.navy, borderBottomWidth: isTablet ? 0 : 2, borderBottomColor: colors.navy }}>
            <Image source={require('../../assets/logo-healthai-coach.png')} accessibilityLabel="HealthAI Coach"
              style={{ width: isTablet ? 172 : 132, height: isTablet ? 112 : 86, mixBlendMode: 'multiply' }} resizeMode="contain" />
            <H1>Bienvenue dans PULSE.</H1>
            <P muted style={{ fontSize: 19, lineHeight: 27 }}>Votre espace personnel pour suivre vos objectifs, vos défis et votre progression.</P>
            <View style={{ marginTop: space[4] }}><PrivacyNote /></View>
            {isTablet ? <Pulse beat={0.5} style={{ marginTop: space[6] }} /> : null}
          </View>

          <View style={{ flex: isTablet ? 1 : undefined, padding: isTablet ? space[10] : space[5], justifyContent: 'center', minHeight: isTablet ? 460 : undefined }}>
            {welcome ? (
              <WelcomeMark name={firstName} onDone={() => setHold(false)} />
            ) : (
              <>
                <Kicker>Connexion</Kicker>
                <H2 style={{ fontSize: 30, lineHeight: 36 }}>Se connecter</H2>
                <P muted size="sm">Les champs marqués * sont obligatoires.</P>

                <View style={{ marginTop: space[3] }}><Alert message={shown} /></View>

                <Field label="Adresse e-mail" required error={errors.email}>
                  <Input label="Adresse e-mail" required error={errors.email} value={email} onChangeText={setEmail}
                    placeholder="prenom.nom@demo.healthaicoach.fr" keyboardType="email-address" autoCapitalize="none"
                    autoCorrect={false} autoComplete="email" textContentType="username" inputMode="email"
                    returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
                </Field>
                <Field label="Mot de passe" required error={errors.password}>
                  <Input ref={passwordRef} label="Mot de passe" required error={errors.password} value={password}
                    onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password"
                    textContentType="password" returnKeyType="go" onSubmitEditing={onSubmit} />
                </Field>
                <View style={{ marginTop: space[5] }}>
                  <Button label={busy ? 'Connexion en cours…' : 'Se connecter'} onPress={onSubmit} busy={busy} block />
                </View>
              </>
            )}
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
