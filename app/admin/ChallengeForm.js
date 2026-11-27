'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CHALLENGE_CATEGORIES, CHALLENGE_STATUSES, CHALLENGE_UNITS, LIMITS } from '@/lib/domain/challenge-rules.mjs';
import styles from './admin.module.css';

const EMPTY = { title: '', category: '', description: '', startDate: '', endDate: '', targetValue: '', unit: '', status: 'UPCOMING' };

// Formulaire de création ou de modification d'un défi (US-ADM-02, 03).
// La validation qui fait foi est côté serveur ; ce formulaire affiche ses erreurs champ par champ,
// au plus près de chaque champ (HAC-PROD-001 §8).
export default function ChallengeForm({ challenge }) {
  const router = useRouter();
  const editing = Boolean(challenge);
  const [values, setValues] = useState(editing ? { ...EMPTY, ...challenge, targetValue: String(challenge.targetValue) } : EMPTY);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [sending, setSending] = useState(false);

  const update = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setErrors({});
    setGlobalError('');
    const url = editing ? `/api/admin/challenges/${encodeURIComponent(challenge.challengeId)}` : '/api/admin/challenges';
    const payload = {
      title: values.title, category: values.category, description: values.description, startDate: values.startDate,
      endDate: values.endDate, targetValue: values.targetValue, unit: values.unit, status: values.status,
    };
    try {
      const response = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        router.push(`/admin?message=${editing ? 'modifie' : 'cree'}`);
        router.refresh();
        return;
      }
      if (response.status === 400 && Array.isArray(body.details)) {
        const byField = {};
        for (const d of body.details) byField[d.field] ??= d.message;
        setErrors(byField);
      }
      setGlobalError(typeof body.message === 'string' ? body.message : 'Une erreur est survenue. Merci de réessayer.');
    } catch {
      setGlobalError('Le service ne répond pas. Merci de réessayer dans un instant.');
    } finally {
      setSending(false);
    }
  }

  const field = (name, label, input, hint) => (
    <div className={styles.field}>
      <label htmlFor={name}>{label} <span aria-hidden="true">*</span></label>
      {input}
      {hint && <span className={styles.hint} id={`${name}-hint`}>{hint}</span>}
      {errors[name] && <span className={styles.fieldError} id={`${name}-error`}>{errors[name]}</span>}
    </div>
  );
  const common = (name, hint) => ({
    id: name, name, required: true, value: values[name], onChange: update(name),
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': [hint && `${name}-hint`, errors[name] && `${name}-error`].filter(Boolean).join(' ') || undefined,
  });

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <p className={styles.hint}>Tous les champs marqués * sont obligatoires.</p>
      {globalError && <p className={styles.error} role="alert">{globalError}</p>}

      {field('title', 'Titre', <input type="text" maxLength={LIMITS.title} {...common('title')} />)}
      <div className={styles.row}>
        {field('category', 'Catégorie', (
          <select {...common('category')}>
            <option value="">Choisir…</option>
            {CHALLENGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        ))}
        {field('status', 'Statut', (
          <select {...common('status', 'OPEN : ouvert aux inscriptions ; UPCOMING : à venir ; CLOSED : clôturé, plus modifiable ensuite.')}>
            {CHALLENGE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        ), 'OPEN : ouvert aux inscriptions ; UPCOMING : à venir ; CLOSED : clôturé, plus modifiable ensuite.')}
      </div>
      {field('description', 'Description', <textarea rows={3} maxLength={LIMITS.description} {...common('description')} />)}
      <div className={styles.row}>
        {field('startDate', 'Début', <input type="date" {...common('startDate')} />)}
        {field('endDate', 'Fin', <input type="date" {...common('endDate')} />)}
      </div>
      <div className={styles.row}>
        {field('targetValue', 'Cible', <input type="text" inputMode="decimal" {...common('targetValue', 'Nombre positif, ex. 10000 ou 1,8')} />, 'Nombre positif, ex. 10000 ou 1,8')}
        {field('unit', 'Unité', (
          <select {...common('unit')}>
            <option value="">Choisir…</option>
            {CHALLENGE_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        ))}
      </div>

      <div className={styles.actions}>
        <button className={styles.button} type="submit" disabled={sending}>
          {sending ? 'Enregistrement…' : editing ? 'Enregistrer les modifications' : 'Créer le défi'}
        </button>
        <a className={`${styles.button} ${styles.secondary}`} href="/admin">Annuler</a>
      </div>
    </form>
  );
}
