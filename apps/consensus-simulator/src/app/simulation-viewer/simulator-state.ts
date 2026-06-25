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
import {
  NodeStateMachineState
} from "../../../../../libs/core/state-machine-api/src/lib/components/state-machine-instance-viewer";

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

  public clear(): void {
    this.nodesEventLog.set({});
    this.nodesStateMachineState.set({});
    this.lastTick.set(null);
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
