import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { Clock } from '@consensus-simulator/clock';
import { ConsensusHandlerFactory } from '@consensus-simulator/algorithm-api';
import { SimulatorNode } from './node';
import { StateMachineConfig } from './state-machine-config';

export class NetworkNodeFactoryImpl<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements NetworkNodeFactory<MessagePayload>
{
  constructor(
    private readonly clock: Clock,
    private readonly consensusHandlerFactory: ConsensusHandlerFactory<
      MessagePayload,
      Event
    >,
    private readonly stateMachineConfig: StateMachineConfig<State, Event>
  ) {}

  public create(
    networkNodeActions: NetworkNodeActions<MessagePayload>,
    nodeId: SimulatorNodeId
  ): NetworkNode<MessagePayload> {
    return new SimulatorNode(
      this.clock,
      networkNodeActions,
      this.consensusHandlerFactory,
      this.stateMachineConfig,
      nodeId
    );
  }
}
