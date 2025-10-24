import { RequestVoteResponse } from '../payload';
import { MessageHandlerActions } from '../message-handler-actions';

export function onRequestVoteResponse<Event>(
  payload: RequestVoteResponse,
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  const currentState = messageHandlerActions.getCurrentState();
  if (payload.term > currentState.currentTerm) {
    messageHandlerActions.becomeFollower(payload.term);
    messageHandlerActions.setupNodeTimer();
    return;
  }
  if (currentState.mode !== 'candidate') {
    return;
  }
  if (payload.term < currentState.currentTerm) {
    return;
  }
  if (!payload.voteGranted) {
    return;
  }
  messageHandlerActions.addCandidateVote();
  const majorityVotes = messageHandlerActions.getMajorityVotes();
  const currentVotes = messageHandlerActions.getCandidateVotes();
  if (currentVotes !== null && currentVotes >= majorityVotes) {
    messageHandlerActions.becomeLeader();
    messageHandlerActions
      .getOtherNodeIds()
      .forEach((nodeId) => messageHandlerActions.sendAppendEntries(nodeId, []));
    messageHandlerActions.setupNodeTimer();
  }
}
