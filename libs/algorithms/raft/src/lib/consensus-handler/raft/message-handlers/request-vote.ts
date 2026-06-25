import { SimulatorNodeId } from '@consensus-simulator/core/network';
import { RequestVote } from '../payload';
import { MessageHandlerActions } from '../message-handler-actions';

export function onRequestVote<Event>(
  from: SimulatorNodeId,
  payload: RequestVote,
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  const currentState = messageHandlerActions.getCurrentState();
  if (payload.term < currentState.currentTerm) {
    messageHandlerActions.sendRequestVoteResponse(from, false);
    return;
  }
  if (payload.term > currentState.currentTerm) {
    messageHandlerActions.becomeFollower(payload.term);
    messageHandlerActions.markVotedFor(from);
    messageHandlerActions.setupNodeTimer();
    messageHandlerActions.sendRequestVoteResponse(from, true);
    return;
  }
  if (currentState.mode !== 'follower') {
    messageHandlerActions.sendRequestVoteResponse(from, false);
    return;
  }
  if (currentState.votedFor !== null && currentState.votedFor !== from) {
    messageHandlerActions.sendRequestVoteResponse(from, false);
    return;
  }
  const grantVote = logCheck(
    payload.lastLogTerm,
    payload.lastLogIndex,
    messageHandlerActions.getLastLogIndex(),
    messageHandlerActions.getLastLogTerm()
  );
  if (grantVote) {
    messageHandlerActions.markVotedFor(from);
    messageHandlerActions.setupNodeTimer();
  }
  messageHandlerActions.sendRequestVoteResponse(from, grantVote);
}

function logCheck(
  payloadLastLogTerm: number,
  payloadLastLogIndex: number,
  lastLogIndex: number,
  lastLogTerm: number
): boolean {
  if (payloadLastLogTerm < lastLogTerm) {
    return false;
  }
  if (payloadLastLogTerm > lastLogTerm) {
    return true;
  }
  return payloadLastLogIndex >= lastLogIndex;
}
