import {Component, computed, input, output} from "@angular/core";
import {
  NodeStateMachineState,
  StateMachineInstanceViewer
} from "../../../../../../core/state-machine-api/src/lib/components/state-machine-instance-viewer";

@Component({
  selector: 'app-test-component',
  templateUrl: './finite-state-machine-viewer.component.html',
})
export class FiniteStateMachineViewerComponent<State extends PropertyKey, Event extends PropertyKey>
  implements StateMachineInstanceViewer<State, Event>
{
  public readonly nodeState = input<NodeStateMachineState<State>>();
  public readonly stateMachineEvent = output<Event>();
  protected readonly jsonStateOld = computed(() =>
    JSON.stringify(this.nodeState()?.oldState)
  );
  protected readonly jsonStateNew = computed(() =>
    JSON.stringify(this.nodeState()?.newState)
  );

  protected onSendRequested(event: string): void {
    // fixme: buttons for events should be built from transitions config
    this.stateMachineEvent.emit(event as Event);
  }

  protected readonly parseInt = Number.parseInt;
}
