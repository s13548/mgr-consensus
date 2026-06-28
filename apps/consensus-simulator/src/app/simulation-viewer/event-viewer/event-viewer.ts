import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { SimulatorEvent } from '@consensus-simulator/simulator';
import { stringify } from '@consensus-simulator/core/qol';
import { NgClass } from '@angular/common';

// todo: optimize + maybe component per row + render only visible rows
@Component({
  selector: 'app-event-viewer',
  imports: [NgClass],
  templateUrl: './event-viewer.html',
  styleUrl: './event-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventViewer {
  public readonly events =
    input.required<ReadonlyArray<SimulatorEvent<unknown, unknown>>>();
  protected readonly wrappedEvents = computed<
    ReadonlyArray<Wrapped<SimulatorEvent<unknown, unknown>>>
  >(() => {
    const expanded = this.expanded();
    return this.events().map((event, idx) => ({
      value: event,
      isExpanded: expanded.has(idx),
    }));
  });
  private readonly expanded = signal<Set<number>>(new Set());
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    effect(() => {
      if(this.events()) {
        this.expanded.set(new Set());
      }
    });
  }

  protected toggleExpanded(idx: number): void {
    this.expanded.update((expanded) => {
      if (expanded.has(idx)) {
        return new Set([...expanded].filter((i) => i !== idx));
      } else {
        return new Set([...expanded, idx]);
      }
    });
    this.cdr.markForCheck();
  }

  protected trackByIdentity(
    _: number,
    item: Wrapped<SimulatorEvent<unknown, unknown>>
  ): SimulatorEvent<unknown, unknown> {
    return item.value;
  }

  protected readonly stringify = stringify;
}

type Wrapped<T> = { readonly value: T; readonly isExpanded?: boolean };
