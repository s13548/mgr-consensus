import {
  NodeStateMachineState,
  StateMachineInstanceViewer
} from "../../../../../../core/state-machine-api/src/lib/components/state-machine-instance-viewer";
import {KeyValueCommand, KeyValueState} from "@consensus-simulator/state-machines/key-value-store";
import {Component, computed, input, output} from "@angular/core";

@Component({
  selector: 'app-test-component',
  templateUrl: './key-value-store-viewer.component.html',
})
export class KeyValueStoreViewerComponent
  implements StateMachineInstanceViewer<KeyValueState, KeyValueCommand>
{
  public readonly nodeState = input<NodeStateMachineState<KeyValueState>>();
  public readonly stateMachineEvent = output<KeyValueCommand>();
  protected readonly jsonStateOld = computed(() =>
    JSON.stringify(this.nodeState()?.oldState)
  );
  protected readonly jsonStateNew = computed(() =>
    JSON.stringify(this.nodeState()?.newState)
  );

  protected onSendRequested(key: string, value: number): void {
    this.stateMachineEvent.emit({
      type: 'set',
      key,
      value,
    });
  }

  protected readonly parseInt = Number.parseInt;
}
