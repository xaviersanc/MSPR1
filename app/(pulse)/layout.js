// Zone utilisateur PULSE (M3) : connexion + espace personnel.
// Le groupe de routes « (pulse) » n'apparaît pas dans l'URL. La charte graphique (pulse.css)
// est limitée à la classe .pulse pour ne pas modifier l'espace d'administration (M4).
import './pulse.css';

export default function PulseLayout({ children }) {
  return <div className="pulse">{children}</div>;
}
