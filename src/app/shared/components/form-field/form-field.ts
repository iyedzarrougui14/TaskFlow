import { Component, input } from '@angular/core';
import { FieldVisualState } from '../../forms/field-state';

/**
 * Enveloppe d'un champ de formulaire : libellé, marque « obligatoire », coche « valide » et zone de messages d'erreur.
 *
 * Contenu projeté :
 *  - le contrôle (input / select / textarea),
 *  - `[fieldHint]` : texte d'aide à droite du libellé (ex. compteur de caractères),
 *  - `[fieldError]` : messages d'erreur, affichés seulement si `state` vaut « invalid ».
 */
@Component({
  selector: 'app-form-field',
  host: { class: 'block' },
  templateUrl: './form-field.html',
})
export class FormField {
  label = input.required<string>();
  /** id du contrôle projeté (attribut `for` du label). */
  fieldId = input.required<string>();
  required = input(false);
  state = input<FieldVisualState>('neutral');
}
