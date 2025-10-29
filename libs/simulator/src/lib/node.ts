import { StateMachine } from '@consensus-simulator/state-machine';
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
import { StateMachineConfig } from './state-machine-config';
import { Observable } from 'rxjs';
import { ConsensusHandlerEvent } from './events';

export class SimulatorNode<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements NetworkNode<MessagePayload>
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
    stateMachineConfig: StateMachineConfig<State, Event>,
    nodeId: SimulatorNodeId
  ) {
    this.stateMachine = new StateMachine<State, Event>(
      stateMachineConfig.transitions,
      stateMachineConfig.initialState
    );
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
