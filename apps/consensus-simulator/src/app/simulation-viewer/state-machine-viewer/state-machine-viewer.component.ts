import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  inputBinding,
  outputBinding,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { NodeStateMachineState } from '@consensus-simulator/core/state-machine-api';
import { NodeId, SimulatorNodeId } from '@consensus-simulator/core/network';
import { SimulationService } from '../_services/simulation.service';
import { SimulatorState } from '../simulator-state';
import { ClientRequest } from '@consensus-simulator/core/algorithm-api';
import { ErrorsService } from '../_services/errors.service';

@Component({
  selector: 'app-state-machine-viewer',
  templateUrl: './state-machine-viewer.component.html',
  styleUrls: ['./state-machine-viewer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateMachineViewerComponent<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> {
  public readonly simulatorState =
    input.required<
      SimulatorState<MessagePayload, StateMachineState, StateMachineEvent>
    >();
  private readonly simulationService = inject(SimulationService);
  private readonly errorsService = inject(ErrorsService);
  public readonly stateMachineViewerComponent = computed(
    () =>
      this.simulationService.simulatorWithUiConfig$()?.nodeStateViewerComponent
  );
  public readonly selectedNodeId = input.required<NodeId | null>();
  protected readonly selectedNodeStateMachineState =
    computed<NodeStateMachineState<StateMachineState> | null>(() => {
      const selectedNodeId = this.selectedNodeId();
      if (!selectedNodeId) {
        return null;
      }
      return this.simulatorState().getNodeStateMachineState(selectedNodeId);
    });
  private readonly stateMachineViewerHost = viewChild(
    'stateMachineViewerHost',
    { read: ViewContainerRef }
  );

  constructor() {
    effect(() => {
      const stateMachineViewerHost = this.stateMachineViewerHost();
      if (!stateMachineViewerHost) {
        return;
      }
      stateMachineViewerHost.clear();
      const stateMachineViewerComponent = this.stateMachineViewerComponent();
      if (stateMachineViewerComponent) {
        stateMachineViewerHost.createComponent(stateMachineViewerComponent, {
          bindings: [
            // todo: why doesn't IntelliJ understand bindings' names?
            inputBinding('nodeState', this.selectedNodeStateMachineState),
            outputBinding<StateMachineEvent>('stateMachineEvent', (event) =>
              this.sendClientRequest(
                this.selectedNodeId() as SimulatorNodeId,
                event
              )
            ),
          ],
        });
      }
    });
  }

  protected sendClientRequest(
    nodeId: SimulatorNodeId,
    requestPayload: StateMachineEvent
  ): void {
    const simulator =
      this.simulationService.simulatorWithUiConfig$()?.simulator;
    const ts = new Date().getTime();
    const msg: ClientRequest<StateMachineEvent> = {
      type: 'ClientRequest',
      event: requestPayload,
      requestId: `req-${ts}`,
    };
    this.errorsService.doWithErrorHandling(() => {
      simulator?.sendClientMessage(nodeId, msg);
    });
  }
}
