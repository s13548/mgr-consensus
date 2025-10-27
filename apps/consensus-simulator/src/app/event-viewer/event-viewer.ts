import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SimulatorEvent } from '@consensus-simulator/simulator';

@Component({
  selector: 'app-event-viewer',
  imports: [],
  templateUrl: './event-viewer.html',
  styleUrl: './event-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventViewer {
  public readonly events = input<ReadonlyArray<SimulatorEvent<unknown, unknown, unknown>>>();

  protected readonly JSON = JSON;
  protected trackByIdentity<T>(index: number, item: T): T {
    return item;
  }
}
