import { Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { HighlightDirective } from '../../directives/highlight.directive';

@Component({
  selector: 'app-selectable-card',
  host: { class: 'block h-full' },
  imports: [NgClass, HighlightDirective],
  templateUrl: './selectable-card.html',
})
export class SelectableCard {
  selected = input(false);
  actionLabel = input('Sélectionner');
  selectedLabel = input('Sélectionné');
  action = output<void>();
}
