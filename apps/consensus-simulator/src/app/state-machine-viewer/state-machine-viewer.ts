import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { NodeStateMachineState } from '../simulator-state.model';
import { StateMachineConfig } from '@consensus-simulator/finite-state-machine';

@Component({
  selector: 'app-state-machine-viewer',
  imports: [],
  templateUrl: './state-machine-viewer.html',
  styleUrl: './state-machine-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateMachineViewer<StateMachineEvent> {
  public readonly config =
    input<StateMachineConfig<unknown & PropertyKey, unknown & PropertyKey>>();
  public readonly nodeStateMachineState = input<NodeStateMachineState<
    unknown,
    StateMachineEvent
  > | null>();
  public readonly transition = output<StateMachineEvent>();

  protected doTransition(event: StateMachineEvent): void {
    this.transition.emit(event);
  }
}
