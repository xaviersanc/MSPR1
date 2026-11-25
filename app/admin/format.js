// Affichage d'une période « 01/02 → 28/02 » comme sur HAC-UX-001 p. 10 (année ajoutée si elle diffère).
export function formatPeriod(startDate, endDate) {
  const short = (iso) => {
    const [y, m, d] = String(iso).slice(0, 10).split('-');
    return { text: `${d}/${m}`, year: y };
  };
  const start = short(startDate);
  const end = short(endDate);
  if (start.year !== end.year) return `${start.text}/${start.year} → ${end.text}/${end.year}`;
  return `${start.text} → ${end.text}`;
}

export function formatDate(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}
