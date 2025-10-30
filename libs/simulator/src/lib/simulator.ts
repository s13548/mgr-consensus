import {
  createSimulatorNodeId,
  Network,
  NetworkEvent,
  NetworkNode,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import {
  Clock,
  createClock,
  TickEvent,
  TicksToRun,
  TimerRegistry,
} from '@consensus-simulator/clock';
import { createArray } from '@consensus-simulator/qol';
import { NetworkNodeFactoryImpl } from './network-node-factory';
import {
  ClientMessagePayload,
  ConsensusHandlerFactory,
} from '@consensus-simulator/algorithm-api';
import { merge, Observable } from 'rxjs';
import { SimulatorNodeEvent } from './node';
import { StateMachineFactory } from '@consensus-simulator/state-machine-api';

type SimulatorMessagePayload<MessagePayload, StateMachineEvent> =
  | MessagePayload
  | ClientMessagePayload<StateMachineEvent>;

export class Simulator<MessagePayload, StateMachineState, StateMachineEvent> {
  private readonly clock: Clock & TimerRegistry;
  private readonly networkNodeFactory: NetworkNodeFactoryImpl<
    SimulatorMessagePayload<MessagePayload, StateMachineEvent>,
    StateMachineState,
    StateMachineEvent
  >;
  private readonly network: Network<
    SimulatorMessagePayload<MessagePayload, StateMachineEvent>
  >;

  constructor(
    consensusHandlerFactory: ConsensusHandlerFactory<
      SimulatorMessagePayload<MessagePayload, StateMachineEvent>,
      StateMachineEvent
    >,
    stateMachineFactory: StateMachineFactory<
      StateMachineState,
      StateMachineEvent
    >,
    nodeCount: number,
    clientHandler: NetworkNode<
      SimulatorMessagePayload<MessagePayload, StateMachineEvent>
    >
  ) {
    this.clock = createClock();
    const nodeIds: ReadonlyArray<SimulatorNodeId> = createNodeIds(nodeCount);
    this.networkNodeFactory = new NetworkNodeFactoryImpl<
      SimulatorMessagePayload<MessagePayload, StateMachineEvent>,
      StateMachineState,
      StateMachineEvent
    >(
      this.clock,
      this.clock.subRegistry('nodes'),
      consensusHandlerFactory,
      stateMachineFactory
    );
    this.network = new Network<
      SimulatorMessagePayload<MessagePayload, StateMachineEvent>
    >(
      this.clock,
      this.clock.subRegistry('network'),
      nodeIds,
      this.networkNodeFactory,
      clientHandler
    );
    this.clock.rerunCurrentTick();
  }

  public doTicks(ticksToRun: TicksToRun): void {
    this.clock.doTicks(ticksToRun);
  }

  public getEvents(): Observable<
    SimulatorEvent<
      SimulatorMessagePayload<MessagePayload, StateMachineEvent>,
      StateMachineState,
      StateMachineEvent
    >
  > {
    const observables: Observable<
      SimulatorEvent<
        SimulatorMessagePayload<MessagePayload, StateMachineEvent>,
        StateMachineState,
        StateMachineEvent
      >
    >[] = [
      this.network.getEvents(),
      this.clock.getEvents(),
      ...this.networkNodeFactory.getNodes().map((node) => node.getEvents()),
    ];
    return merge(...observables);
  }

  public sendClientMessage(
    to: SimulatorNodeId,
    payload: ClientMessagePayload<StateMachineEvent>
  ): void {
    this.network.sendClientMessage(to, payload);
  }
}

export type SimulatorEvent<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> = {
  readonly type: string;
  readonly timestamp: number;
} & (
  | SimulatorNodeEvent<StateMachineState, StateMachineEvent>
  | NetworkEvent<MessagePayload>
  | TickEvent
);

function createNodeIds(nodeCount: number): ReadonlyArray<SimulatorNodeId> {
  return createArray(nodeCount).map((i) => createSimulatorNodeId(i));
}
