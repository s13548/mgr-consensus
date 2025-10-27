import { Injectable, signal } from '@angular/core';
import {
  ConsensusHandlerStateMachineTransitionEvent,
  SimulatorEvent,
} from '@consensus-simulator/simulator';
import { NodeId } from '@consensus-simulator/network';
import {
  getRecordKeys,
  ImmutablePartialRecord,
} from '@consensus-simulator/qol';

@Injectable()
export class SimulatorStateService<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> {
  private readonly nodesEventLog = signal<
    NodesEventLog<MessagePayload, StateMachineState, StateMachineEvent>
  >({});
  private readonly nodesStateMachineState = signal<
    NodesStateMachineState<StateMachineState, StateMachineEvent>
  >({});
  private readonly lastTick = signal<number | null>(null);

  public getNodeIds(): ReadonlyArray<NodeId> {
    return Array.from(
      new Set<NodeId>([
        ...getRecordKeys(this.nodesEventLog()),
        ...getRecordKeys(this.nodesStateMachineState()),
      ])
    ).sort((a, b) => a.localeCompare(b));
  }

  public getNodeEventLog(
    nodeId: NodeId
  ): SingleNodeEventLog<MessagePayload, StateMachineState, StateMachineEvent> {
    return this.nodesEventLog()[nodeId] ?? [];
  }

  public getNodeStateMachineState(
    nodeId: NodeId
  ): NodeStateMachineState<StateMachineState, StateMachineEvent> | null {
    return this.nodesStateMachineState()[nodeId] ?? null;
  }

  public getLastTick(): number | null {
    return this.lastTick();
  }

  public clear(): void {
    this.nodesEventLog.set({});
    this.nodesStateMachineState.set({});
    this.lastTick.set(null);
  }

  public onEvent(
    event: SimulatorEvent<MessagePayload, StateMachineState, StateMachineEvent>
  ): void {
    switch (event.type) {
      case 'message-received':
        this.appendNodeEventLog(event.to, event);
        return;
      case 'message-sent':
        this.appendNodeEventLog(event.from, event);
        return;
      case 'node-log':
        this.appendNodeEventLog(event.nodeId, event);
        return;
      case 'state-machine-transition':
        this.appendNodeEventLog(event.nodeId, event);
        this.updateNodeStateMachineState(event);
        return;
      case 'node-created':
        this.appendNodeEventLog(event.nodeId, event);
        return;
      case 'tick':
        this.lastTick.set(event.timestamp);
        return;
      default:
        return event;
    }
  }

  private appendNodeEventLog(
    nodeId: NodeId,
    event: SimulatorEvent<MessagePayload, StateMachineState, StateMachineEvent>
  ): void {
    this.nodesEventLog.update((nodesEventLog) => {
      const oldNodeEventLog = nodesEventLog[nodeId];
      const newNodeEventLogg = oldNodeEventLog
        ? [event, ...oldNodeEventLog]
        : [event];
      return {
        ...nodesEventLog,
        [nodeId]: newNodeEventLogg,
      };
    });
  }

  private updateNodeStateMachineState(
    event: ConsensusHandlerStateMachineTransitionEvent<
      StateMachineState,
      StateMachineEvent
    >
  ): void {
    const stateMachineState: NodeStateMachineState<
      StateMachineState,
      StateMachineEvent
    > = {
      oldState: event.oldState,
      newState: event.newState,
      availableTransitions: event.availableTransitions,
    };
    this.nodesStateMachineState.update((value) => ({
      ...value,
      [event.nodeId]: stateMachineState,
    }));
  }
}

export interface NodeStateMachineState<StateMachineState, StateMachineEvent> {
  readonly oldState: StateMachineState;
  readonly newState: StateMachineState;
  readonly availableTransitions: ReadonlyArray<StateMachineEvent>;
}

type NodesStateMachineState<StateMachineState, StateMachineEvent> =
  ImmutablePartialRecord<
    NodeId,
    NodeStateMachineState<StateMachineState, StateMachineEvent>
  >;

export type SingleNodeEventLog<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> = ReadonlyArray<
  SimulatorEvent<MessagePayload, StateMachineState, StateMachineEvent>
>;

type NodesEventLog<MessagePayload, StateMachineState, StateMachineEvent> =
  ImmutablePartialRecord<
    NodeId,
    SingleNodeEventLog<MessagePayload, StateMachineState, StateMachineEvent>
  >;
