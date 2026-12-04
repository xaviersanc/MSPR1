// Validation du formulaire d'objectif côté écran (RG-GOAL-02 : libellé, catégorie, cible > 0,
// unité). Confort de saisie uniquement : le serveur refait toujours le contrôle.
import { CATEGORIES, UNITS, parseDecimal } from './labels.js';

export function validateGoal(form) {
  const errors = {};
  if (!form.label.trim()) errors.label = 'Indiquez un libellé.';
  const target = parseDecimal(form.targetValue);
  if (String(form.targetValue).trim() === '') errors.targetValue = 'Indiquez une valeur cible.';
  else if (!(target > 0)) errors.targetValue = 'Indiquez une valeur supérieure à 0.';
  if (!CATEGORIES.includes(form.category)) errors.category = 'Choisissez une catégorie.';
  if (!UNITS.includes(form.unit)) errors.unit = 'Choisissez une unité.';
  return { errors, value: { label: form.label.trim(), category: form.category, targetValue: target, unit: form.unit } };
}
