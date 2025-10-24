import { ConsensusHandlerActions } from '@consensus-simulator/algorithm-api';
import {
  NetworkNodeActions,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { Clock, Timer, TimerActions } from '@consensus-simulator/clock';
import { StateMachine } from '@consensus-simulator/state-machine';
import { Observable, ReplaySubject } from 'rxjs';
import { stringify } from '@consensus-simulator/qol';

export class ConsensusHandlerActionsImpl<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements ConsensusHandlerActions<MessagePayload, Event>
{
  private readonly eventsSubject = new ReplaySubject<ConsensusHandlerEvent>();

  constructor(
    private readonly networkNodeActions: NetworkNodeActions<MessagePayload>,
    private readonly clock: Clock,
    private readonly stateMachine: StateMachine<State, Event>,
    private readonly nodeId: SimulatorNodeId
  ) {}

  public getEvents(): Observable<ConsensusHandlerEvent> {
    return this.eventsSubject.asObservable();
  }

  public getMyId(): SimulatorNodeId {
    return this.nodeId;
  }

  public sendMessage(to: NodeId, payload: MessagePayload): void {
    this.networkNodeActions.send(to, payload);
  }

  public applyEvent(event: Event): void {
    this.stateMachine.send(event);
  }

  public getAllNodes(): ReadonlyArray<SimulatorNodeId> {
    return this.networkNodeActions.getAllNodes();
  }

  public schedule(delay: number, action: TimerActions): Timer {
    return this.clock.startTimer(delay, action);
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
}

export type ConsensusHandlerEvent = ConsensusHandlerLogEvent;

type ConsensusHandlerLogEvent = {
  readonly type: 'node-log';
  readonly nodeId: SimulatorNodeId;
  readonly timestamp: number;
  readonly message: string;
};
