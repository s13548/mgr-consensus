import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  InjectionToken,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  Simulator,
  SimulatorEvent,
  StateMachineConfig,
} from '@consensus-simulator/simulator';
import { createRaft, RaftMessagePayload } from '@consensus-simulator/raft';
import { toObservable } from '@angular/core/rxjs-interop';
import { mergeMap, of } from 'rxjs';
import {
  isSimulatorNodeId,
  NetworkNode,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { NgStyle } from '@angular/common';
import { doWithErrorHandling } from '@consensus-simulator/qol';
import { ClientRequest } from '@consensus-simulator/algorithm-api';
import { EventViewer } from './event-viewer/event-viewer';
import { StateMachineViewer } from './state-machine-viewer/state-machine-viewer';
import { SimulatorStateService } from './simulator-state.service';

const TTT = new InjectionToken<SimulatorStateService<RaftMessagePayload<StateMachineEvent>, StateMachineState, StateMachineEvent>>('TTT');

@Component({
  imports: [RouterModule, NgStyle, EventViewer, StateMachineViewer],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly nodesEventLog = signal<
    NodesEventLog<RaftMessagePayload<StateMachineEvent>, StateMachineState>
  >(new Map());
  protected readonly nodesStateMachineState = signal<
    ReadonlyMap<NodeId, NodeStateMachineState>
  >(new Map());
  protected readonly lastTick = signal<number | null>(null);
  protected readonly selectedNodeId = signal<NodeId | null>(null);
  protected readonly errors = signal<ReadonlyArray<Error>>([]);
  protected readonly selectedNodeEventLog = computed<
    SingleNodeEventLog<unknown, StateMachineState, StateMachineEvent>
  >(() => {
    const selectedNodeId = this.selectedNodeId();
    if (!selectedNodeId) {
      return [];
    }
    const nodesEventLog = this.nodesEventLog();
    const selectedNodeEventLog = nodesEventLog.get(selectedNodeId);
    return selectedNodeEventLog ? [...selectedNodeEventLog] : [];
  });
  protected readonly selectedNodeStateMachineState =
    computed<NodeStateMachineState | null>(() => {
      const selectedNodeId = this.selectedNodeId();
      if (!selectedNodeId) {
        return null;
      }
      const nodesStateMachineState = this.nodesStateMachineState();
      const selectedNodeStateMachineState =
        nodesStateMachineState.get(selectedNodeId);
      return selectedNodeStateMachineState
        ? selectedNodeStateMachineState
        : null;
    });

  protected readonly keepRunning = signal(false);

  private readonly simulator = signal<Simulator<
    RaftMessagePayload<StateMachineEvent>,
    StateMachineState,
    StateMachineEvent
  > | null>(null);

  private clientRequestNo = 0;

  constructor() {
    toObservable(this.simulator)
      .pipe(mergeMap((simulator) => (simulator ? simulator.getEvents() : of())))
      .subscribe((event) => {
        this.nodesEventLog.update((nodesEventLog) => {
          switch (event.type) {
            case 'message-received':
              return appendNodeEventLog(nodesEventLog, event.to, event);
            case 'message-sent':
              return appendNodeEventLog(nodesEventLog, event.from, event);
            case 'node-log':
            case 'state-machine-transition':
              return appendNodeEventLog(nodesEventLog, event.nodeId, event);
            case 'node-created':
              return appendNodeEventLog(nodesEventLog, event.nodeId, event);
            case 'tick':
              return nodesEventLog;
          }
        });
        if (event.type === 'state-machine-transition') {
          this.nodesStateMachineState.update((nodesStateMachineState) => {
            const newNodesStateMachineState = new Map(nodesStateMachineState);
            const stateMachineState: NodeStateMachineState = {
              oldState: event.oldState,
              newState: event.newState,
              availableTransitions: event.availableTransitions,
            };
            newNodesStateMachineState.set(event.nodeId, stateMachineState);
            return newNodesStateMachineState;
          });
        }
        if (event.type === 'tick') {
          this.lastTick.set(event.timestamp);
        }
      });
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
    stateMachineEvent: StateMachineEvent
  ): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => {
        const msg: ClientRequest<StateMachineEvent> = {
          type: 'ClientRequest',
          event: stateMachineEvent,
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
        const raft = createRaft<StateMachineEvent>(2);
        const clientHandler: NetworkNode<
          RaftMessagePayload<StateMachineEvent>
        > = {
          receiveMessage: (
            from: NodeId,
            payload: RaftMessagePayload<StateMachineEvent>
          ) => this.handleClientMessage(from, payload),
        };
        return new Simulator<
          RaftMessagePayload<StateMachineEvent>,
          StateMachineState,
          StateMachineEvent
        >(raft, stateMachineConfig, 5, clientHandler);
      },
      (err) => this.onError(err)
    );
    this.errors.set([]);
    this.simulator.set(simulator);
    this.selectedNodeId.set(null);
    this.nodesEventLog.set(new Map());
  }

  private handleClientMessage(
    from: NodeId,
    payload: RaftMessagePayload<StateMachineEvent>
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
}

type SingleNodeEventLog<MessagePayload, StateMachineState, StateMachineEvent> =
  ReadonlyArray<
    SimulatorEvent<MessagePayload, StateMachineState, StateMachineEvent>
  >;
type NodesEventLog<MessagePayload, StateMachineState> = ReadonlyMap<
  NodeId,
  SingleNodeEventLog<MessagePayload, StateMachineState, StateMachineEvent>
>;

function appendNodeEventLog<MessagePayload>(
  nodesEventLog: NodesEventLog<MessagePayload, StateMachineState>,
  nodeId: NodeId,
  event: SimulatorEvent<MessagePayload, StateMachineState, StateMachineEvent>
): NodesEventLog<MessagePayload, StateMachineState> {
  const mutableNodesEventLog = new Map<
    NodeId,
    SingleNodeEventLog<MessagePayload, StateMachineState, StateMachineEvent>
  >(nodesEventLog);
  const singleNodeEventLog = nodesEventLog.get(nodeId);
  const mutableSingleNodeEventLog = singleNodeEventLog
    ? [...singleNodeEventLog]
    : [];
  mutableSingleNodeEventLog.unshift(event);
  mutableNodesEventLog.set(nodeId, mutableSingleNodeEventLog);
  return mutableNodesEventLog;
}

type NodeStateMachineState = {
  readonly oldState: StateMachineState;
  readonly newState: StateMachineState;
  readonly availableTransitions: ReadonlyArray<StateMachineEvent>;
};

type StateMachineEvent = 'evt1' | 'evt2';
type StateMachineState = 'state1' | 'state2';

const stateMachineConfig: StateMachineConfig<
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
