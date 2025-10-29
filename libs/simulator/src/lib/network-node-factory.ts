import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { ReadonlyClock, TimerSubRegistry } from '@consensus-simulator/clock';
import { ConsensusHandlerFactory } from '@consensus-simulator/algorithm-api';
import { SimulatorNode } from './node';
import { StateMachineConfig } from './state-machine-config';

export class NetworkNodeFactoryImpl<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements NetworkNodeFactory<MessagePayload>
{
  private readonly nodes: SimulatorNode<MessagePayload, State, Event>[] = [];

  constructor(
    private readonly clock: ReadonlyClock,
    private readonly timerSubRegistry: TimerSubRegistry,
    private readonly consensusHandlerFactory: ConsensusHandlerFactory<
      MessagePayload,
      Event
    >,
    private readonly stateMachineConfig: StateMachineConfig<State, Event>
  ) {}

  public getNodes(): ReadonlyArray<
    SimulatorNode<MessagePayload, State, Event>
  > {
    return this.nodes;
  }

  public create(
    networkNodeActions: NetworkNodeActions<MessagePayload>,
    nodeId: SimulatorNodeId
  ): NetworkNode<MessagePayload> {
    const node = new SimulatorNode(
      this.clock,
      this.timerSubRegistry.subRegistry(nodeId),
      networkNodeActions,
      this.consensusHandlerFactory,
      this.stateMachineConfig,
      nodeId
    );
    this.nodes.push(node);
    return node;
  }
}
