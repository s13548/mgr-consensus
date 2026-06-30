import { signal } from '@angular/core';
import {
  ConsensusHandlerStateMachineTransitionEvent,
  SimulatorEvent,
} from '@consensus-simulator/simulator';
import { NodeId } from '@consensus-simulator/core/network';
import {
  getRecordKeys,
  ImmutablePartialRecord,
} from '@consensus-simulator/core/qol';
import { ClientMessagePayload } from '@consensus-simulator/core/algorithm-api';
import { NodeStateMachineState } from '@consensus-simulator/core/state-machine-api';

export class SimulatorState<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> {
  private readonly nodesEventLog = signal<
    NodesEventLog<MessagePayload, StateMachineState>
  >({});
  private readonly nodesStateMachineState = signal<
    NodesStateMachineState<StateMachineState>
  >({});
  private readonly lastTick = signal<number | null>(null);
  private readonly messagesInTransit = signal<
    MessagesInTransit<MessagePayload, StateMachineEvent>
  >({});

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
  ): SingleNodeEventLog<MessagePayload, StateMachineState> {
    return this.nodesEventLog()[nodeId] ?? [];
  }

  public getNodeStateMachineState(
    nodeId: NodeId
  ): NodeStateMachineState<StateMachineState> | null {
    return this.nodesStateMachineState()[nodeId] ?? null;
  }

  public getLastTick(): number | null {
    return this.lastTick();
  }

  public getMessagesInTransit(): ReadonlyArray<
    MessageInTransit<MessagePayload | ClientMessagePayload<StateMachineEvent>>
  > {
    return Object.values(this.messagesInTransit()).filter(
      (v) => v !== undefined
    );
  }

  public clear(): void {
    this.nodesEventLog.set({});
    this.nodesStateMachineState.set({});
    this.lastTick.set(null);
    this.messagesInTransit.set({});
  }

  public onEvent(
    event: SimulatorEvent<
      MessagePayload | ClientMessagePayload<StateMachineEvent>,
      StateMachineState
    >
  ): void {
    switch (event.type) {
      case 'message-received':
        this.appendNodeEventLog(event.to, event);
        this.messagesInTransit.update((messagesInTransit) => {
          const { [event.messageId]: _, ...rest } = messagesInTransit;
          return rest;
        });
        return;
      case 'message-sent':
        this.appendNodeEventLog(event.from, event);
        this.messagesInTransit.update((messagesInTransit) => ({
          ...messagesInTransit,
          [event.messageId]: {
            messageId: event.messageId,
            from: event.from,
            to: event.to,
            timestamp: event.timestamp,
            estimatedReceive: event.estimatedReceive,
            payload: event.payload,
          },
        }));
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
    event: SimulatorEvent<
      MessagePayload | ClientMessagePayload<StateMachineEvent>,
      StateMachineState
    >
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
    event: ConsensusHandlerStateMachineTransitionEvent<StateMachineState>
  ): void {
    const stateMachineState: NodeStateMachineState<StateMachineState> = {
      oldState: event.oldState,
      newState: event.newState,
    };
    this.nodesStateMachineState.update((value) => ({
      ...value,
      [event.nodeId]: stateMachineState,
    }));
  }
}

type NodesStateMachineState<StateMachineState> = ImmutablePartialRecord<
  NodeId,
  NodeStateMachineState<StateMachineState>
>;

type NodesEventLog<MessagePayload, StateMachineState> = ImmutablePartialRecord<
  NodeId,
  SingleNodeEventLog<MessagePayload, StateMachineState>
>;

type SingleNodeEventLog<MessagePayload, StateMachineState> = ReadonlyArray<
  SimulatorEvent<MessagePayload, StateMachineState>
>;

type MessagesInTransit<MessagePayload, StateMachineEvent> =
  ImmutablePartialRecord<
    string,
    MessageInTransit<MessagePayload | ClientMessagePayload<StateMachineEvent>>
  >;

export type MessageInTransit<MessagePayload> = {
  readonly messageId: string;
  readonly from: NodeId;
  readonly to: NodeId;
  readonly timestamp: number;
  readonly estimatedReceive: number;
  readonly payload: MessagePayload;
};
