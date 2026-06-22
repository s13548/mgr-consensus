import { SimulatorNodeId } from '@consensus-simulator/core/network';
import { AppendEntriesResponse } from '../payload';
import { MessageHandlerActions } from '../message-handler-actions';
import { LeaderNodeState } from '../state';
import { recordGetOrDefault } from '@consensus-simulator/core/qol';

export function onAppendEntriesResponse<Event>(
  from: SimulatorNodeId,
  payload: AppendEntriesResponse,
  actions: MessageHandlerActions<Event>
): void {
  const state = actions.getCurrentState();
  if (payload.term > state.currentTerm) {
    actions.becomeFollower(payload.term);
    actions.setupNodeTimer();
    return;
  }
  if (state.mode !== 'leader' || payload.term < state.currentTerm) {
    return;
  }
  if (payload.success) {
    actions.incrementMatchAndNextIndex(from, payload.matchIndex);
    const commitIndex = findMatchIndexMedian(
      state,
      actions.getOtherNodeIds(),
      actions.getLastLogIndex()
    );
    const commitTerm = actions.getTermAtLogIndex(commitIndex);
    if (state.currentTerm === commitTerm) {
      actions.commit(commitIndex);
    }
  } else {
    actions.decrementNextIndex(from);
    actions.sendAppendEntries(from);
  }
}

function findMatchIndexMedian(
  state: LeaderNodeState,
  otherNodeIds: ReadonlyArray<SimulatorNodeId>,
  lastLogIndex: number
): number {
  const matchIndexMap: Map<SimulatorNodeId, number> = new Map();
  otherNodeIds.forEach((nodeId: SimulatorNodeId) => {
    const nodeMatchIndex = recordGetOrDefault(state.matchIndex, nodeId, 0);
    matchIndexMap.set(nodeId, nodeMatchIndex);
  });
  const matchIndexSorted = [lastLogIndex, ...matchIndexMap.values()].sort(
    (a, b) => a - b
  );
  const matchIndexMedianIndex = Math.floor(matchIndexSorted.length / 2);
  return matchIndexSorted[matchIndexMedianIndex];
}
