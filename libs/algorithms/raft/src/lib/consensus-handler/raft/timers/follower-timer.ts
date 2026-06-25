import { MessageHandlerActions } from '../message-handler-actions';

export function onFollowerTimer<Event>(
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  messageHandlerActions.becomeCandidate();
  messageHandlerActions.setupNodeTimer();
  messageHandlerActions
    .getOtherNodeIds()
    .forEach((nodeId) => messageHandlerActions.sendRequestVote(nodeId));
}
