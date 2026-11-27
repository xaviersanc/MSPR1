'use client';
// P2 – Préférences (KAN-66). Valeurs limitées aux listes autorisées (RG-PREF-02 à 05),
// confirmation visible après enregistrement, valeur conservée après rechargement (REC-06).
import { useCallback, useEffect, useRef, useState } from 'react';
import { preferences } from '@/services/api';
import { useSession } from '@/components/pulse/SessionProvider';
import { useLoad } from '@/components/pulse/useLoad';
import { Alert, EmptyState, Field, LoadingCard } from '@/components/pulse/ui';
import { CATEGORIES, FREQUENCES, LABELS, MOMENTS, actionMessage } from '@/components/pulse/labels';

const SAVED = { tone: 'success', title: 'Préférences enregistrées', text: 'Vos nouveaux réglages sont pris en compte.' };

export default function PreferencesPage() {
  const { identity, handleAuthError } = useSession();
  const load = useCallback(() => preferences.get(), []);
  const { status, data, error, setData } = useLoad(load);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const messageRef = useRef(null);

  useEffect(() => { if (data) setForm(data); }, [data]);
  useEffect(() => { if (message) messageRef.current?.focus(); }, [message]);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  async function onSubmit(event) {
    event.preventDefault();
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
    }
  }

  return (
    <main className="main" id="contenu">
      <div className="page-head">
        <div><h1>Mes préférences</h1><p>Ces paramètres personnalisent votre expérience PULSE.</p></div>
      </div>

      {status === 'loading' && <LoadingCard label="Chargement de vos préférences…" />}
      {status === 'error' && error.code === 'PREFERENCES_NOT_FOUND' && (
        <EmptyState icon="user" title="Aucune préférence enregistrée"
          text="Vos préférences ne sont pas encore disponibles. Elles apparaîtront ici dès qu’elles seront créées." />
      )}
      {status === 'error' && error.code !== 'PREFERENCES_NOT_FOUND' && <Alert message={actionMessage(error.code)} />}

      {status === 'ready' && form && (
        <>
          <div ref={messageRef} tabIndex={-1} style={{ outline: 'none', marginBottom: message ? 24 : 0 }}>
            <Alert message={message} />
          </div>
          <div className="split">
            <section className="card card--blue stack" aria-labelledby="t-profil">
              <h2 id="t-profil" style={{ color: 'var(--blue-strong)' }}>Mon profil</h2>
              <p style={{ fontSize: '1.25rem', fontWeight: 700 }}>{identity.displayName}</p>
              <dl className="dl">
                <div><dt>Thème prioritaire</dt><dd>{LABELS.category[data.themePrioritaire]}</dd></div>
                <div><dt>Notifications</dt><dd>{data.notifications ? 'Activées' : 'Désactivées'}</dd></div>
                <div><dt>Rappel</dt><dd>{LABELS.frequence[data.frequenceRappel]}{data.frequenceRappel !== 'AUCUN' ? ` · ${LABELS.moment[data.momentPrefere].toLowerCase()}` : ''}</dd></div>
                <div><dt>Participation aux défis</dt><dd>{data.participationDefis ? 'Oui' : 'Non'}</dd></div>
              </dl>
            </section>

            <section className="card" aria-labelledby="t-edit">
              <h2 id="t-edit" className="sr-only">Modifier mes préférences</h2>
              <form onSubmit={onSubmit} noValidate>
                <Field id="p-theme" label="Thème prioritaire">
                  <select className="select" id="p-theme" value={form.themePrioritaire} onChange={set('themePrioritaire')}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)}
                  </select>
                </Field>
                <Field id="p-freq" label="Fréquence de rappel">
                  <select className="select" id="p-freq" value={form.frequenceRappel} onChange={set('frequenceRappel')}>
                    {FREQUENCES.map((c) => <option key={c} value={c}>{LABELS.frequence[c]}</option>)}
                  </select>
                </Field>
                <Field id="p-moment" label="Moment préféré">
                  <select className="select" id="p-moment" value={form.momentPrefere} onChange={set('momentPrefere')}>
                    {MOMENTS.map((c) => <option key={c} value={c}>{LABELS.moment[c]}</option>)}
                  </select>
                </Field>
                <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                  <label className="switch" htmlFor="p-notif">
                    <span>Notifications</span>
                    <input type="checkbox" id="p-notif" role="switch" checked={form.notifications} onChange={set('notifications')} />
                  </label>
                  <label className="switch" htmlFor="p-chal">
                    <span>Participer aux défis</span>
                    <input type="checkbox" id="p-chal" role="switch" checked={form.participationDefis} onChange={set('participationDefis')} />
                  </label>
                </div>
                <div className="form-actions">
                  <button className="btn btn--primary btn--block" type="submit" disabled={busy} aria-busy={busy}>
                    {busy ? 'Enregistrement…' : 'Enregistrer les modifications'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
