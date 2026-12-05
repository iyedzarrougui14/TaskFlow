import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { todayIso } from '../utils/date.utils';

/**
 * Partie 4.1 : le texte ne doit pas être composé uniquement d'espaces.
 * Comme les validateurs Angular standards, une valeur vide est ignorée (c'est `Validators.required` qui s'en charge).
 */
export function notBlank(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    return typeof value === 'string' && value.length > 0 && value.trim().length === 0
      ? { blank: true }
      : null;
  };
}

/**
 * Partie 4.2 : la date d'échéance doit être supérieure ou égale à la date du jour.
 *
 * `unchangedValue` (mode modification) : une date déjà enregistrée et laissée telle quelle reste acceptée,
 * sinon il serait impossible de modifier le titre d'une tâche dont l'échéance est passée.
 * Dès que l'utilisateur change la date, la règle s'applique.
 */
export function dueDateNotInPast(
  unchangedValue?: () => string | null | undefined,
  today: () => string = todayIso,
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (typeof value !== 'string' || value === '') return null;
    if (unchangedValue && value === unchangedValue()) return null;
    return value < today() ? { pastDate: { min: today(), actual: value } } : null;
  };
}

/**
 * Partie 4.3 (validation de groupe) : une tâche « Terminé » doit avoir une date d'échéance renseignée.
 * L'erreur est posée sur le FormGroup (`form.errors?.['doneWithoutDueDate']`).
 */
export const doneRequiresDueDate: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const status = group.get('status')?.value;
  const dueDate = group.get('dueDate')?.value;
  return status === 'Terminé' && !dueDate ? { doneWithoutDueDate: true } : null;
};
