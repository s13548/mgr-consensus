import { ConsensusHandlerActions } from '@consensus-simulator/algorithm-api';
import {
  NetworkNodeActions,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/network';
import { Clock, Timer, TimerActions } from '@consensus-simulator/clock';
import { StateMachine } from '@consensus-simulator/state-machine';

export class ConsensusHandlerActionsImpl<
  MessagePayload,
  State extends PropertyKey,
  Event extends PropertyKey
> implements ConsensusHandlerActions<MessagePayload, Event>
{
  constructor(
    private readonly networkNodeActions: NetworkNodeActions<MessagePayload>,
    private readonly clock: Clock,
    private readonly stateMachine: StateMachine<State, Event>,
    private readonly nodeId: SimulatorNodeId
  ) {}

  public getMyId(): SimulatorNodeId {
    return this.nodeId;
  }

  public sendMessage(to: NodeId, payload: MessagePayload): void {
    this.networkNodeActions.send(to, payload);
  }

  public commitEvent(event: Event): void {
    this.stateMachine.send(event);
  }

  public getAllNodes(): ReadonlyArray<NodeId> {
    return this.networkNodeActions.getAllNodes();
  }

  public schedule(delay: number, action: TimerActions): Timer {
    return this.clock.startTimer(delay, action);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public log(...data: any[]): void {
    console.log(this.clock.getTicksElapsed(), `${this.nodeId}: `, ...data);
  }
}
