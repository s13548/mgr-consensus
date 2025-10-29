import { ConsensusHandlerActions } from '@consensus-simulator/algorithm-api';
import {
  NetworkNodeActions,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { ReadonlyClock, TimerSubRegistry } from '@consensus-simulator/clock';
import { StateMachine } from '@consensus-simulator/state-machine';
import { Observable, ReplaySubject } from 'rxjs';
import { stringify } from '@consensus-simulator/qol';
import { ConsensusHandlerEvent } from './events';

export class ConsensusHandlerActionsImpl<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements ConsensusHandlerActions<MessagePayload, Event>
{
  private readonly eventsSubject = new ReplaySubject<
    ConsensusHandlerEvent<State, Event>
  >();

  constructor(
    private readonly networkNodeActions: NetworkNodeActions<MessagePayload>,
    private readonly clock: ReadonlyClock,
    private readonly timerSubRegistry: TimerSubRegistry,
    private readonly stateMachine: StateMachine<State, Event>,
    private readonly nodeId: SimulatorNodeId
  ) {
    const initialStateMachineState = this.stateMachine.getCurrentState();
    this.triggerStateMachineTransitionEvent(initialStateMachineState);
  }

  public getEvents(): Observable<ConsensusHandlerEvent<State, Event>> {
    return this.eventsSubject.asObservable();
  }

  public getMyId(): SimulatorNodeId {
    return this.nodeId;
  }

  public sendMessage(to: NodeId, payload: MessagePayload): void {
    this.networkNodeActions.send(to, payload);
  }

  public applyEvent(event: Event): void {
    const oldState = this.stateMachine.getCurrentState();
    const transitioned = this.stateMachine.send(event);
    if (transitioned) {
      this.triggerStateMachineTransitionEvent(oldState);
    }
  }

  public getAllNodes(): ReadonlyArray<SimulatorNodeId> {
    return this.networkNodeActions.getAllNodes();
  }

  public getTimerRegistry(id: string): TimerSubRegistry {
    return this.timerSubRegistry.subRegistry(id);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public log(...data: any[]): void {
    this.eventsSubject.next({
      type: 'node-log',
      nodeId: this.nodeId,
      timestamp: this.clock.getTicksElapsed(),
      message: data.map((v) => stringify(v)).join(' '),
    });
  }

  private triggerStateMachineTransitionEvent(oldState: State): void {
    this.eventsSubject.next({
      type: 'state-machine-transition',
      nodeId: this.nodeId,
      timestamp: this.clock.getTicksElapsed(),
      oldState,
      newState: this.stateMachine.getCurrentState(),
      availableTransitions: this.stateMachine.getAvailableTransitions(),
    });
  }
}
