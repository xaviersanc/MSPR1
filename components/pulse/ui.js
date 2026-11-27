// Composants visuels communs (KAN-63), repris de la maquette validée (maquette/*.html).
// Purement présentationnels : aucun appel réseau ici.
import { BADGE, LABELS, percent } from './labels';

// ------------------------------------------------------------------ icônes (décoratives)
const PATHS = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  flag: <path d="M5 21V4h12l-2 4 2 4H5" />,
  chart: <path d="M4 20V11M10 20V5M16 20v-6M2 20h20" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />,
  shieldCheck: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5v.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  ban: <><circle cx="12" cy="12" r="9" /><path d="M5.5 5.5l13 13" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  drop: <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />,
  minus: <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
};
export function Icon({ name, size, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
      focusable="false" width={size} height={size} {...rest}>
      {PATHS[name]}
    </svg>
  );
}

// ------------------------------------------------------------------ alertes
const ALERT_ICON = { success: 'check', error: 'alert', warning: 'alert', info: 'info' };

// `message` = { tone, title, text } (voir labels.js). role=alert pour les erreurs (annoncé
// tout de suite par les lecteurs d'écran), role=status pour les confirmations.
export function Alert({ message, children, icon, id }) {
  if (!message) return null;
  const tone = message.tone ?? 'info';
  const role = tone === 'success' || tone === 'info' ? 'status' : 'alert';
  return (
    <div className={`alert alert--${tone}`} role={role} id={id}>
      <Icon name={icon ?? ALERT_ICON[tone]} />
      <div>
        <strong>{message.title}</strong>
        {message.text}
        {children}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ badges de statut
export function StatusBadge({ kind, status, label }) {
  const text = label ?? { goal: LABELS.goalStatus, challenge: LABELS.challengeStatus, participation: LABELS.participationStatus }[kind]?.[status] ?? status;
  return <span className={`badge ${BADGE[kind]?.[status] ?? ''}`}>{text}</span>;
}

// ------------------------------------------------------------------ progression
export function ProgressBar({ current, target, tone = '', label }) {
  const pct = percent(current, target);
  return (
    <div className={`progress ${tone ? `progress--${tone}` : ''}`} role="progressbar"
      aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${label} : ${pct} %`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

// ------------------------------------------------------------------ états vides et chargement
export function EmptyState({ icon = 'target', title, text, action, inline = false }) {
  if (inline) {
    return (
      <div className="empty empty--inline">
        <Icon name={icon} />
        <div><h3 style={{ margin: 0 }}>{title}</h3><p className="small muted">{text}{action ? <> {action}</> : null}</p></div>
      </div>
    );
  }
  return (
    <div className="empty">
      <Icon name={icon} />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function LoadingCard({ label = 'Chargement…' }) {
  return (
    <div className="card stack" aria-busy="true">
      <div className="skeleton" style={{ width: '50%', height: 18 }} />
      <div className="skeleton" />
      <div className="skeleton" style={{ width: '80%' }} />
      <p className="xs muted" role="status">{label}</p>
    </div>
  );
}

export function PrivacyNote() {
  return (
    <div className="privacy" role="note">
      <Icon name="shieldCheck" />
      <div><strong>Confidentialité</strong><br />Votre employeur n’accède pas à vos données individuelles.</div>
    </div>
  );
}

// Champ de formulaire : label relié, astérisque d'obligation, erreur au plus près du champ.
export function Field({ id, label, required = false, error, hint, children }) {
  return (
    <div className={`field ${error ? 'is-error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="req" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-err`}><Icon name="alert" width={16} height={16} />{error}</p>}
    </div>
  );
}
// Attributs d'accessibilité à poser sur l'input d'un <Field>.
export const fieldA11y = (id, error, required = false) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-err` : undefined,
  'aria-required': required || undefined,
});
