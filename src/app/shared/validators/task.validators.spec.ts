import { FormControl, FormGroup } from '@angular/forms';
import { doneRequiresDueDate, dueDateNotInPast, notBlank } from './task.validators';

describe('validateurs personnalisés', () => {
  describe('notBlank', () => {
    const validate = (value: string) => notBlank()(new FormControl(value));

    it('accepte un titre normal', () => expect(validate('Développer la page d’accueil')).toBeNull());
    it('refuse un titre fait uniquement d’espaces', () => expect(validate('   ')).toEqual({ blank: true }));
    it('laisse la valeur vide à Validators.required', () => expect(validate('')).toBeNull());
  });

  describe('dueDateNotInPast', () => {
    const today = () => '2026-12-05';
    const validate = (value: string, unchanged?: () => string | undefined) =>
      dueDateNotInPast(unchanged, today)(new FormControl(value));

    it('accepte aujourd’hui et le futur', () => {
      expect(validate('2026-12-05')).toBeNull();
      expect(validate('2027-01-01')).toBeNull();
    });
    it('refuse une date passée', () => expect(validate('2026-12-04')?.['pastDate']).toBeTruthy());
    it('ignore une valeur vide (required s’en charge)', () => expect(validate('')).toBeNull());
    it('tolère une date passée inchangée (mode modification) mais pas une autre date passée', () => {
      expect(validate('2026-09-10', () => '2026-09-10')).toBeNull();
      expect(validate('2026-09-11', () => '2026-09-10')?.['pastDate']).toBeTruthy();
    });
  });

  describe('doneRequiresDueDate (groupe)', () => {
    const group = (status: string, dueDate: string) =>
      new FormGroup({ status: new FormControl(status), dueDate: new FormControl(dueDate) }, doneRequiresDueDate);

    it('refuse « Terminé » sans date', () => expect(group('Terminé', '').errors).toEqual({ doneWithoutDueDate: true }));
    it('accepte « Terminé » avec une date', () => expect(group('Terminé', '2026-12-10').errors).toBeNull());
    it('accepte un autre statut sans date', () => expect(group('En cours', '').errors).toBeNull());
  });
});
