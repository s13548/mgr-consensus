import {
  NetworkNode,
  NetworkNodeActions,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import {
  ConsensusHandler,
  ConsensusHandlerFactory,
} from '@consensus-simulator/algorithm-api';
import { ReadonlyClock, TimerSubRegistry } from '@consensus-simulator/clock';

import { ConsensusHandlerActionsImpl } from './consensus-handler-actions';
import { Observable } from 'rxjs';
import { ConsensusHandlerEvent } from './events';
import {
  StateMachine,
  StateMachineFactory,
} from '@consensus-simulator/state-machine-api';

export class SimulatorNode<MessagePayload, State, Event>
  implements NetworkNode<MessagePayload>
{
  private readonly stateMachine: StateMachine<State, Event>;
  private readonly consensusHandlerActions: ConsensusHandlerActionsImpl<
    MessagePayload,
    State,
    Event
  >;
  private readonly consensusHandler: ConsensusHandler<MessagePayload>;

  constructor(
    clock: ReadonlyClock,
    timerSubRegistry: TimerSubRegistry,
    networkNodeActions: NetworkNodeActions<MessagePayload>,
    consensusHandlerFactory: ConsensusHandlerFactory<MessagePayload, Event>,
    stateMachineFactory: StateMachineFactory<State, Event>,
    nodeId: SimulatorNodeId
  ) {
    this.stateMachine = stateMachineFactory.create();
    this.consensusHandlerActions = new ConsensusHandlerActionsImpl<
      MessagePayload,
      State,
      Event
    >(
      networkNodeActions,
      clock,
      timerSubRegistry.subRegistry('consensus-handler'),
      this.stateMachine,
      nodeId
    );
    this.consensusHandler = consensusHandlerFactory.create(
      this.consensusHandlerActions
    );
  }

  public getEvents(): Observable<SimulatorNodeEvent<State, Event>> {
    return this.consensusHandlerActions.getEvents();
  }

  receiveMessage(from: NodeId, payload: MessagePayload): void {
    this.consensusHandler.onMessage(from, payload);
  }
}

export type SimulatorNodeEvent<State, Event> = ConsensusHandlerEvent<
  State,
  Event
>;
