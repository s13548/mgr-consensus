import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  Simulator,
  SimulatorEvent,
  StateMachineConfig,
} from '@consensus-simulator/simulator';
import {
  RaftConsensusHandlerFactoryImpl,
  RaftMessagePayload,
} from '@consensus-simulator/raft';
import { toObservable } from '@angular/core/rxjs-interop';
import { mergeMap, of } from 'rxjs';
import {
  isSimulatorNodeId,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { NgStyle } from '@angular/common';
import { doWithErrorHandling } from '@consensus-simulator/qol';
import { ClientRequest } from '@consensus-simulator/algorithm-api';

@Component({
  imports: [RouterModule, NgStyle],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly nodesEventLog = signal<
    NodesEventLog<RaftMessagePayload<StateMachineEvent>>
  >(new Map());
  protected readonly selectedNodeId = signal<NodeId | null>(null);
  protected readonly errors = signal<ReadonlyArray<Error>>([]);
  private readonly simulator = signal<Simulator<
    RaftMessagePayload<StateMachineEvent>,
    StateMachineState,
    StateMachineEvent
  > | null>(null);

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
              return appendNodeEventLog(nodesEventLog, event.nodeId, event);
            case 'node-created':
              return appendNodeEventLog(nodesEventLog, event.nodeId, event);
          }
        });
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

  protected sendClientRequest(nodeId: SimulatorNodeId): void {
    const simulator = this.simulator();
    doWithErrorHandling(
      () => {
        const msg: ClientRequest<StateMachineEvent> = {
          type: 'ClientRequest',
          event: 'evt1',
          requestId: '123',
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
      () =>
        new Simulator<
          RaftMessagePayload<StateMachineEvent>,
          StateMachineState,
          StateMachineEvent
        >(
          new RaftConsensusHandlerFactoryImpl<StateMachineEvent>(2),
          stateMachineConfig,
          5,
          {
            receiveMessage: (
              from: NodeId,
              payload: RaftMessagePayload<StateMachineEvent>
            ) => this.handleClientMessage(from, payload),
          }
        ),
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
  protected trackByIdentity<T>(index: number, item: T): T {
    return item;
  }
}

type SingleNodeEventLog<MessagePayload> = ReadonlyArray<
  SimulatorEvent<MessagePayload>
>;
type NodesEventLog<MessagePayload> = ReadonlyMap<
  NodeId,
  SingleNodeEventLog<MessagePayload>
>;

function appendNodeEventLog<MessagePayload>(
  nodesEventLog: NodesEventLog<MessagePayload>,
  nodeId: NodeId,
  event: SimulatorEvent<MessagePayload>
): NodesEventLog<MessagePayload> {
  const mutableNodesEventLog = new Map<
    NodeId,
    SingleNodeEventLog<MessagePayload>
  >(nodesEventLog);
  const singleNodeEventLog = nodesEventLog.get(nodeId);
  const mutableSingleNodeEventLog = singleNodeEventLog
    ? [...singleNodeEventLog]
    : [];
  mutableSingleNodeEventLog.unshift(event);
  mutableNodesEventLog.set(nodeId, mutableSingleNodeEventLog);
  return mutableNodesEventLog;
}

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
