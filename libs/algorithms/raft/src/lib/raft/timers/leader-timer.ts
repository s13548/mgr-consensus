import { MessageHandlerActions } from '../message-handler-actions';

export function onLeaderTimer<Event>(
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  messageHandlerActions
    .getOtherNodeIds()
    .forEach((nodeId) => messageHandlerActions.sendAppendEntries(nodeId, []));
  messageHandlerActions.setupNodeTimer();
}
