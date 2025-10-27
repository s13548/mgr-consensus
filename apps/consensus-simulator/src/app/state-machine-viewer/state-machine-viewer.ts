import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { StateMachineConfig } from '@consensus-simulator/simulator';

@Component({
  selector: 'app-state-machine-viewer',
  imports: [],
  templateUrl: './state-machine-viewer.html',
  styleUrl: './state-machine-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateMachineViewer<
  StateMachineState extends PropertyKey,
  StateMachineEvent
> {
  public readonly config =
    input<StateMachineConfig<StateMachineState, unknown & PropertyKey>>();
  public readonly previousState = input<StateMachineState>();
  public readonly currentState = input<StateMachineState>();
  public readonly availableTransitions =
    input<ReadonlyArray<StateMachineEvent>>();
  public readonly transition = output<StateMachineEvent>();

  protected doTransition(event: StateMachineEvent): void {
    this.transition.emit(event);
  }
}
