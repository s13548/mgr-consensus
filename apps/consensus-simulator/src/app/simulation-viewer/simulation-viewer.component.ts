import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  inputBinding,
  outputBinding,
  signal,
  Type,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { mergeMap, of } from 'rxjs';
import { Simulator, SimulatorEvent } from '@consensus-simulator/simulator';
import { SimulatorState } from './simulator-state';
import {
  isSimulatorNodeId,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/core/network';
import { EventViewer } from '../event-viewer/event-viewer';
import { NodeSelector } from '../node-selector/node-selector';
import { doWithErrorHandling } from '@consensus-simulator/core/qol';
import { ClientRequest } from '@consensus-simulator/core/algorithm-api';
import {
  NodeStateMachineState, StateMachineInstanceViewer
} from "../../../../../libs/core/state-machine-api/src/lib/components/state-machine-instance-viewer";

@Component({
  selector: 'app-simulation-viewer',
  imports: [EventViewer, NodeSelector],
  templateUrl: './simulation-viewer.component.html',
  styleUrl: './simulation-viewer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationViewerComponent<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> {
  public readonly simulator = input<
    Simulator<MessagePayload, StateMachineState, StateMachineEvent> | undefined
  >(undefined);
  public readonly stateMachineViewerComponent =
    input<Type<StateMachineInstanceViewer<StateMachineState, StateMachineEvent>>>();
  protected readonly stateMachineViewerHost = viewChild(
    'stateMachineViewerHost',
    { read: ViewContainerRef }
  );
  private readonly simulatorState = new SimulatorState<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  >();
  protected readonly nodeIds = computed<ReadonlyArray<NodeId>>(() =>
    this.simulatorState.getNodeIds()
  );
  protected readonly selectedNodeId = signal<NodeId | null>(null);
  protected readonly selectedNodeEventLog = computed<
    ReadonlyArray<SimulatorEvent<MessagePayload, StateMachineState>>
  >(() => {
    const selectedNodeId = this.selectedNodeId();
    if (!selectedNodeId) {
      return [];
    }
    return this.simulatorState.getNodeEventLog(selectedNodeId);
  });
  protected readonly selectedNodeStateMachineState =
    computed<NodeStateMachineState<StateMachineState> | null>(() => {
      const selectedNodeId = this.selectedNodeId();
      if (!selectedNodeId) {
        return null;
      }
      return this.simulatorState.getNodeStateMachineState(selectedNodeId);
    });
  protected readonly lastTick = computed<number | null>(() =>
    this.simulatorState.getLastTick()
  );
  private clientRequestNo = 0;

  constructor() {
    toObservable(this.simulator)
      .pipe(
        takeUntilDestroyed(),
        mergeMap((simulator) => (simulator ? simulator.getEvents() : of()))
      )
      .subscribe((event) => this.simulatorState.onEvent(event));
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

  public reset(): void {
    this.simulatorState.clear();
    this.selectedNodeId.set(null);
  }

  protected selectNode(nodeId: NodeId): void {
    this.selectedNodeId.set(nodeId);
  }

  protected sendClientRequest(
    nodeId: SimulatorNodeId,
    requestPayload: StateMachineEvent
  ): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => {
        const msg: ClientRequest<StateMachineEvent> = {
          type: 'ClientRequest',
          event: requestPayload,
          requestId: `req-${++this.clientRequestNo}`,
        };
        simulator?.sendClientMessage(nodeId, msg);
      },
      (err) => console.error(err) //this.onError(err)
    );
  }

  protected readonly isSimulatorNodeId = isSimulatorNodeId;
}
