/** Sous-ensemble commun à AbstractControl (Reactive Forms) et NgModel (Template-driven Forms). */
export interface ControlLike {
  invalid: boolean | null;
  valid: boolean | null;
  touched: boolean | null;
  dirty: boolean | null;
}

export type FieldVisualState = 'neutral' | 'valid' | 'invalid';

/**
 * Un champ n'affiche son état qu'une fois que l'utilisateur a interagi avec lui (touched) ou l'a modifié (dirty) :
 * on n'accueille pas l'utilisateur avec un formulaire entièrement rouge.
 */
export function fieldState(control: ControlLike | null | undefined): FieldVisualState {
  if (!control || !(control.touched || control.dirty)) return 'neutral';
  if (control.invalid) return 'invalid';
  return control.valid ? 'valid' : 'neutral';
}

const BASE =
  'w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4';

const BY_STATE: Record<FieldVisualState, string> = {
  neutral: 'border-slate-200 focus:border-blue-500 focus:ring-blue-100',
  valid: 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100',
  invalid: 'border-red-400 bg-red-50/50 focus:border-red-500 focus:ring-red-100',
};

/** Classes Tailwind d'un champ selon son état de validation. */
export function inputClasses(state: FieldVisualState): string {
  return `${BASE} ${BY_STATE[state]}`;
}
