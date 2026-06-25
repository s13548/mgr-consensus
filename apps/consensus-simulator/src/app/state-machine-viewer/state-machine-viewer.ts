import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import {
  findAvailableTransitions,
  FiniteStateMachineConfig,
} from '@consensus-simulator/state-machines/finite-state-machine';
import {
  NodeStateMachineState
} from "../../../../../libs/core/state-machine-api/src/lib/components/state-machine-instance-viewer";

@Component({
  selector: 'app-state-machine-viewer',
  imports: [],
  templateUrl: './state-machine-viewer.html',
  styleUrl: './state-machine-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateMachineViewer<
  StateMachineState extends PropertyKey,
  StateMachineEvent extends PropertyKey
> {
  public readonly config =
    input<FiniteStateMachineConfig<StateMachineState, StateMachineEvent>>();
  public readonly nodeStateMachineState =
    input<NodeStateMachineState<StateMachineState> | null>();
  public readonly transition = output<StateMachineEvent>();
  protected readonly availableTransitions = computed<
    ReadonlyArray<StateMachineEvent>
  >(() => {
    const config = this.config();
    const nodeStateMachineState = this.nodeStateMachineState();
    if (!config || !nodeStateMachineState) {
      return [];
    }
    return findAvailableTransitions(
      config.transitions,
      nodeStateMachineState.newState
    );
  });

  protected doTransition(event: StateMachineEvent): void {
    this.transition.emit(event);
  }
}
