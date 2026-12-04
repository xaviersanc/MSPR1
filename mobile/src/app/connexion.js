// P1 – Connexion (KAN-64). Messages distincts pour 401, 403 et 503 (RG-AUTH-06) ; champ vide
// signalé sous le champ (400) ; le message 401 ne révèle jamais si le compte existe.
// Retour imposé par le serveur : « Session expirée » ou « Compte désactivé » (reason).
import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, View } from 'react-native';
import { Alert, Button, Card, Field, H1, H2, Input, P, PrivacyNote, Screen, useLayout } from '../components/ui';
import { LOGIN_MESSAGES, loginMessage } from '../lib/labels';
import { homeFor } from '../session/routing';
import { useSession } from '../session/SessionProvider';
import { space } from '../theme';

const REASON_MESSAGES = {
  session: LOGIN_MESSAGES.SESSION_EXPIRED,
  desactive: LOGIN_MESSAGES.AUTH_ACCOUNT_DISABLED,
};

export default function Connexion() {
  const { status, identity, reason, login, clearReason } = useSession();
  const { isTablet } = useLayout();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef(null);

  // Déjà connecté : on ouvre l'espace du rôle retourné par le serveur.
  if (status === 'signedIn') return <Redirect href={homeFor(identity)} />;

  const shown = message ?? REASON_MESSAGES[reason] ?? null;

  async function onSubmit() {
    const next = {};
    if (!email.trim()) next.email = 'Saisissez votre adresse e-mail.';
    if (!password) next.password = 'Saisissez votre mot de passe.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setMessage(null);
    clearReason();
    try {
      await login(email.trim(), password); // la redirection suit le changement de session
    } catch (err) {
      setPassword(''); // on ne garde jamais un mot de passe refusé dans le champ
      if (err.code === 'AUTH_BAD_REQUEST') {
        setErrors({ email: 'Vérifiez votre adresse e-mail.', password: 'Vérifiez votre mot de passe.' });
      } else {
        setMessage(loginMessage(err.code));
      }
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: space[6], marginTop: isTablet ? space[10] : space[4], alignItems: isTablet ? 'center' : 'stretch' }}>
          <View style={{ flex: isTablet ? 1 : undefined, gap: space[4] }}>
            <Image source={require('../../assets/logo-healthai-coach.png')} accessibilityLabel="HealthAI Coach"
              style={{ width: 132, height: 94 }} resizeMode="contain" />
            <H1>Bienvenue dans PULSE</H1>
            <P muted>Votre espace personnel pour suivre vos objectifs, vos défis et votre progression.</P>
            <PrivacyNote />
          </View>

          <Card style={{ flex: isTablet ? 1 : undefined, padding: space[6] }}>
            <H2 style={{ fontSize: 24 }}>Se connecter</H2>
            <P muted size="sm">Les champs marqués * sont obligatoires.</P>

            <Alert message={shown} />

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
            <View style={{ marginTop: space[4] }}>
              <Button label={busy ? 'Connexion en cours…' : 'Se connecter'} onPress={onSubmit} busy={busy} block />
            </View>
          </Card>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
