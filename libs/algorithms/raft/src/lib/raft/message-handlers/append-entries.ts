import { AppendEntries, LogEntry } from '../payload';
import { MessageHandlerActions } from '../message-handler-actions';
import { SimulatorNodeId } from '@consensus-simulator/network';
import { NodeState } from '../state';

export function onAppendEntries<Event>(
  from: SimulatorNodeId,
  payload: AppendEntries<Event>,
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  const currentState = messageHandlerActions.getCurrentState();
  const accept = shouldAccept(payload, currentState);
  if (!accept) {
    messageHandlerActions.sendAppendEntriesResponse(from, false);
    return;
  }
  messageHandlerActions.becomeFollower(payload.term);
  messageHandlerActions.setupNodeTimer();
  const term = messageHandlerActions.getTermAtLogIndex(payload.prevLogIndex);
  if (term !== payload.prevLogTerm) {
    messageHandlerActions.sendAppendEntriesResponse(from, false);
    return;
  }
  const conflictingIndex = findConflictingIndex(
    payload.prevLogIndex,
    payload.entries,
    (index: number) => messageHandlerActions.getTermAtLogIndex(index)
  );
  if (conflictingIndex != null) {
    while (messageHandlerActions.getLastLogIndex() >= conflictingIndex) {
      messageHandlerActions.deleteLastEntry();
    }
  }
  const appendStartIndex = conflictingIndex === null ? 0 : conflictingIndex;
  appendEntries(
    payload.entries,
    appendStartIndex,
    (event: Event, term: number) =>
      messageHandlerActions.appendEntry(event, term)
  );
  messageHandlerActions.commit(payload.leaderCommit);
  messageHandlerActions.sendAppendEntriesResponse(from, true);
}

function shouldAccept(
  payload: AppendEntries<unknown>,
  currentState: NodeState
): boolean {
  if (payload.term < currentState.currentTerm) {
    return false;
  }
  if (payload.term > currentState.currentTerm) {
    return true;
  }
  switch (currentState.mode) {
    case 'leader':
      return false;
    case 'candidate':
    case 'follower':
      return true;
  }
}

function findConflictingIndex<Event>(
  prevLogIndex: number,
  entries: ReadonlyArray<LogEntry<Event>>,
  localTermGetter: (index: number) => number | null
): number | null {
  for (let i = 0; i < entries.length; i++) {
    const index = prevLogIndex + i + 1;
    const entry = entries[i];
    const localTerm = localTermGetter(index);
    if (localTerm !== null && localTerm != entry.term) {
      return index;
    }
  }
  return null;
}

function appendEntries<Event>(
  entries: ReadonlyArray<LogEntry<Event>>,
  appendStartIndex: number,
  appender: (event: Event, term: number) => void
): void {
  for (let i = appendStartIndex; i < entries.length; i++) {
    const entry = entries[i];
    appender(entry.event, entry.term);
  }
}
