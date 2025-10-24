import {
  createSimulatorNodeId,
  Network,
  NetworkEvent,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { Clock, TicksToRun } from '@consensus-simulator/clock';
import { createArray } from '@consensus-simulator/qol';
import { StateMachineConfig } from './state-machine-config';
import { NetworkNodeFactoryImpl } from './network-node-factory';
import { ConsensusHandlerFactory } from '@consensus-simulator/algorithm-api';
import { merge, Observable } from 'rxjs';
import { SimulatorNodeEvent } from './node';

export class Simulator<
  MessagePayload,
  StateMachineState extends PropertyKey,
  StateMachineEvent extends PropertyKey
> {
  private readonly clock: Clock = new Clock();
  private readonly networkNodeFactory: NetworkNodeFactoryImpl<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  >;
  private readonly network: Network<MessagePayload>;

  constructor(
    consensusHandlerFactory: ConsensusHandlerFactory<
      MessagePayload,
      StateMachineEvent
    >,
    stateMachineConfig: StateMachineConfig<
      StateMachineState,
      StateMachineEvent
    >,
    nodeCount: number
  ) {
    const nodeIds = createNodeIds(nodeCount);
    this.networkNodeFactory = new NetworkNodeFactoryImpl<
      MessagePayload,
      StateMachineState,
      StateMachineEvent
    >(this.clock, consensusHandlerFactory, stateMachineConfig);
    this.network = new Network(this.clock, nodeIds, this.networkNodeFactory);
  }

  public doTicks(ticksToRun: TicksToRun): void {
    this.clock.doTicks(ticksToRun);
  }

  public getEvents(): Observable<SimulatorEvent<MessagePayload>> {
    const observables: Observable<SimulatorEvent<MessagePayload>>[] = [
      this.network.getEvents(),
      ...this.networkNodeFactory.getNodes().map((node) => node.getEvents()),
    ];
    return merge(...observables);
  }

  public sendClientMessage(): void {
    this.network.sendClientMessage();
  }
}

export type SimulatorEvent<MessagePayload> = {
  readonly type: string;
  readonly timestamp: number;
} & (SimulatorNodeEvent | NetworkEvent<MessagePayload>);

function createNodeIds(nodeCount: number): ReadonlyArray<SimulatorNodeId> {
  return createArray(nodeCount).map((i) => createSimulatorNodeId(i));
}
