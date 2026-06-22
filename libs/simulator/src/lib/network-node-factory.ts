import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
  SimulatorNodeId,
} from '@consensus-simulator/core/network';
import {
  ReadonlyClock,
  TimerSubRegistry,
} from '@consensus-simulator/core/clock';
import { ConsensusHandlerFactory } from '@consensus-simulator/core/algorithm-api';
import { SimulatorNode } from './node';
import { StateMachineFactory } from '@consensus-simulator/core/state-machine-api';

export class NetworkNodeFactoryImpl<MessagePayload, State, Event>
  implements NetworkNodeFactory<MessagePayload>
{
  private readonly nodes: SimulatorNode<MessagePayload, State, Event>[] = [];

  constructor(
    private readonly clock: ReadonlyClock,
    private readonly timerSubRegistry: TimerSubRegistry,
    private readonly consensusHandlerFactory: ConsensusHandlerFactory<
      MessagePayload,
      Event
    >,
    private readonly stateMachineFactory: StateMachineFactory<State, Event>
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
      this.stateMachineFactory,
      nodeId
    );
    this.nodes.push(node);
    return node;
  }
}
