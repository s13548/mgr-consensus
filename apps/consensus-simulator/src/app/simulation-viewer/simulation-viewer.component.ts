import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { mergeMap, of } from 'rxjs';
import { SimulatorEvent } from '@consensus-simulator/simulator';
import { MessageInTransit, SimulatorState } from './simulator-state';
import { NodeId } from '@consensus-simulator/core/network';
import { NetworkVisualizerComponent } from './network-visualizer/network-visualizer.component';
import { CardComponent } from '../../shared/card/card.component';
import { SimControlsComponent } from './sim-controls/sim-controls.component';
import { EventViewer } from './event-viewer/event-viewer';
import { ErrorViewerComponent } from './error-viewer/error-viewer.component';
import { ErrorsService } from './_services/errors.service';
import { StateMachineViewerComponent } from './state-machine-viewer/state-machine-viewer.component';
import { SimulationService } from './_services/simulation.service';

@Component({
  selector: 'app-simulation-viewer',
  imports: [
    NetworkVisualizerComponent,
    CardComponent,
    SimControlsComponent,
    EventViewer,
    ErrorViewerComponent,
    StateMachineViewerComponent,
  ],
  templateUrl: './simulation-viewer.component.html',
  styleUrl: './simulation-viewer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationViewerComponent<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> {
  private readonly simulationService = inject(SimulationService);
  private readonly simulatorWithUiConfig = computed(() =>
    this.simulationService.simulatorWithUiConfig$()
  );
  protected readonly hasSimulator = computed(
    () => !!this.simulatorWithUiConfig()
  );
  protected readonly simulatorState = new SimulatorState<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  >();
  protected readonly nodeIds = computed<ReadonlyArray<NodeId>>(() =>
    this.simulatorState.getNodeIds()
  );
  protected readonly messagesInTransit = computed<
    ReadonlyArray<MessageInTransit<unknown>>
  >(() => this.simulatorState.getMessagesInTransit());
  protected readonly selectedNodeId = signal<NodeId | null>(null);
  protected readonly showRightPanel = signal<boolean>(false);
  protected readonly selectedNodeEventLog = computed<
    ReadonlyArray<SimulatorEvent<MessagePayload, StateMachineState>>
  >(() => {
    const selectedNodeId = this.selectedNodeId();
    if (!selectedNodeId) {
      return [];
    }
    return this.simulatorState.getNodeEventLog(selectedNodeId);
  });
  protected readonly lastTick = computed<number | null>(() =>
    this.simulatorState.getLastTick()
  );
  private readonly errorsService = inject(ErrorsService);
  protected readonly hasErrors = computed(
    () => this.errorsService.errors$().length > 0
  );
  private readonly networkVisualizer = viewChild.required(
    NetworkVisualizerComponent
  );

  constructor() {
    toObservable(this.simulatorWithUiConfig)
      .pipe(
        takeUntilDestroyed(),
        mergeMap((simulatorWithUiConfig) =>
          simulatorWithUiConfig
            ? simulatorWithUiConfig.simulator.getEvents()
            : of()
        )
      )
      .subscribe((event) => this.simulatorState.onEvent(event));
    effect(() => {
      // effect handling correct animation of cards for selected node
      const nodeIdToBeSelected = this.selectedNodeId();
      const showRightPanel = untracked(() => this.showRightPanel());
      if (!nodeIdToBeSelected) {
        this.showRightPanel.set(false);
      } else if (showRightPanel) {
        this.showRightPanel.set(false);
        setTimeout(() => this.showRightPanel.set(true), 300);
      } else {
        this.showRightPanel.set(true);
      }
    });
  }

  public reset(): void {
    this.simulatorState.clear();
    this.selectedNodeId.set(null);
    this.networkVisualizer().resetPanAndZoom();
  }

  protected selectNode(nodeId: NodeId | null): void {
    this.selectedNodeId.set(nodeId);
  }
}
