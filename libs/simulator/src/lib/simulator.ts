import {
  createSimulatorNodeId,
  Network,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { Clock } from '@consensus-simulator/clock';
import { createArray } from '@consensus-simulator/qol';
import { StateMachineConfig } from './state-machine-config';
import { NetworkNodeFactoryImpl } from './network-node-factory';
import { ConsensusHandlerFactory } from '@consensus-simulator/algorithm-api';

export class Simulator<
  MessagePayload,
  StateMachineState extends PropertyKey,
  StateMachineEvent extends PropertyKey
> {
  private readonly clock: Clock = new Clock();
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
    const networkNodeFactory = new NetworkNodeFactoryImpl<
      MessagePayload,
      StateMachineState,
      StateMachineEvent
    >(this.clock, consensusHandlerFactory, stateMachineConfig);
    this.network = new Network(nodeIds, networkNodeFactory);
  }

  public sendClientMessage(): void {
    this.network.sendClientMessage();
  }
}

function createNodeIds(nodeCount: number): ReadonlyArray<SimulatorNodeId> {
  return createArray(nodeCount).map((i) => createSimulatorNodeId(i));
}
