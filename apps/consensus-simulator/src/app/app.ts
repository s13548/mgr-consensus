import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  InjectionToken,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { Simulator, SimulatorEvent } from '@consensus-simulator/simulator';
import {
  createRaft,
  RaftConfig,
  RaftMessagePayload,
} from '@consensus-simulator/algorithms/raft';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { mergeMap, of } from 'rxjs';
import {
  isSimulatorNodeId,
  NetworkNode,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/core/network';
import { doWithErrorHandling } from '@consensus-simulator/core/qol';
import { ClientRequest } from '@consensus-simulator/core/algorithm-api';
import { EventViewer } from './event-viewer/event-viewer';
import { StateMachineViewer } from './state-machine-viewer/state-machine-viewer';
import { SimulatorStateService } from './simulator-state.service';
import { NodeSelector } from './node-selector/node-selector';
import { NodeStateMachineState } from './simulator-state.model';
import {
  createFiniteStateMachine,
  FiniteStateMachineConfig,
} from '@consensus-simulator/state-machines/finite-state-machine';
import {
  createKeyValueStore,
  KeyValueCommand,
  KeyValueState,
} from '@consensus-simulator/state-machines/key-value-store';

const SIMULATION_STATE_SERVICE = new InjectionToken<
  SimulatorStateService<
    RaftMessagePayload<KeyValueCommand>,
    KeyValueState
  >
>('SIMULATION_STATE_SERVICE');

@Component({
  imports: [RouterModule, EventViewer, StateMachineViewer, NodeSelector],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  providers: [
    {
      provide: SIMULATION_STATE_SERVICE,
      useValue: new SimulatorStateService(),
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly simulatorStateService = inject(SIMULATION_STATE_SERVICE);
  protected readonly selectedNodeId = signal<NodeId | null>(null);
  protected readonly errors = signal<ReadonlyArray<Error>>([]);
  protected readonly nodeIds = computed<ReadonlyArray<NodeId>>(() =>
    this.simulatorStateService.getNodeIds()
  );
  protected readonly selectedNodeEventLog = computed<
    ReadonlyArray<SimulatorEvent<unknown, unknown>>
  >(() => {
    const selectedNodeId = this.selectedNodeId();
    if (!selectedNodeId) {
      return [];
    }
    return this.simulatorStateService.getNodeEventLog(selectedNodeId);
  });
  protected readonly selectedNodeStateMachineState =
    computed<NodeStateMachineState<unknown> | null>(() => {
      const selectedNodeId = this.selectedNodeId();
      if (!selectedNodeId) {
        return null;
      }
      return this.simulatorStateService.getNodeStateMachineState(
        selectedNodeId
      );
    });
  protected readonly lastTick = computed<number | null>(() =>
    this.simulatorStateService.getLastTick()
  );

  protected readonly keepRunning = signal(false);

  private readonly simulator = signal<Simulator<
    RaftMessagePayload<KeyValueCommand>,
    KeyValueState,
    KeyValueCommand
  > | null>(null);

  private clientRequestNo = 0;

  constructor() {
    toObservable(this.simulator)
      .pipe(
        takeUntilDestroyed(),
        mergeMap((simulator) => (simulator ? simulator.getEvents() : of()))
      )
      .subscribe((event) => this.simulatorStateService.onEvent(event));
  }

  protected runUntilEvent(): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => simulator?.doTicks({ type: 'until-next-event', maxTicks: 10000 }),
      (err) => this.onError(err)
    );
  }

  protected runTicks(ticks: number): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => simulator?.doTicks({ type: 'ticks', ticks }),
      (err) => this.onError(err)
    );
  }

  protected startRunningConstantly(): void {
    this.keepRunning.set(true);
    this.runConstantly();
  }

  protected stopRunningConstantly(): void {
    this.keepRunning.set(false);
  }

  private runConstantly(): void {
    window.setTimeout(() => {
      this.runTicks(1);
      if (this.keepRunning()) {
        this.runConstantly();
      }
    }, 10);
  }

  protected sendClientRequest(
    nodeId: SimulatorNodeId,
    requestPayload: KeyValueCommand
  ): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => {
        const msg: ClientRequest<KeyValueCommand> = {
          type: 'ClientRequest',
          event: requestPayload,
          requestId: `req-${++this.clientRequestNo}`,
        };
        simulator?.sendClientMessage(nodeId, msg);
      },
      (err) => this.onError(err)
    );
  }

  protected selectNode(nodeId: NodeId): void {
    this.selectedNodeId.set(nodeId);
  }

  protected createSimulator(): void {
    const simulator = doWithErrorHandling(
      () => {
        const raft = createRaft<KeyValueCommand>(raftConfig);
        const fsm = createKeyValueStore({a: 34});
        const clientHandler: NetworkNode<
          RaftMessagePayload<KeyValueCommand>
        > = {
          receiveMessage: (
            from: NodeId,
            payload: RaftMessagePayload<KeyValueCommand>
          ) => this.handleClientMessage(from, payload),
        };
        return new Simulator<
          RaftMessagePayload<KeyValueCommand>,
          KeyValueState,
          KeyValueCommand
        >(raft, fsm, 5, clientHandler);
      },
      (err) => this.onError(err)
    );
    this.errors.set([]);
    this.simulator.set(simulator);
    this.selectedNodeId.set(null);
    this.simulatorStateService.clear();
  }

  private handleClientMessage(
    from: NodeId,
    payload: RaftMessagePayload<unknown>
  ): void {
    console.log(
      `Client received message from ${from}: ${JSON.stringify(payload)}`
    );
  }

  private onError(err: Error): void {
    console.error(err);
    this.errors.update((errors) => [...errors, err]);
  }

  protected readonly JSON = JSON;
  protected readonly isSimulatorNodeId = isSimulatorNodeId;
  protected readonly stateMachineConfig = stateMachineConfig;
  protected readonly parseInt = Number.parseInt;
}

const raftConfig: RaftConfig = {
  batchSize: 2,
  followerTimeout: { min: 150, max: 300 },
  leaderHeartbeatInterval: 50,
};

type StateMachineEvent = 'evt1' | 'evt2';
type StateMachineState = 'state1' | 'state2';

const stateMachineConfig: FiniteStateMachineConfig<
  StateMachineState,
  StateMachineEvent
> = {
  initialState: 'state1',
  transitions: {
    state1: {
      evt1: 'state2',
    },
    state2: {
      evt2: 'state1',
    },
  },
};
