import { MessageHandlerActions } from '../message-handler-actions';

export function onBackgroundApplyTimer<Event>(
  messageHandlerActions: MessageHandlerActions<Event>
): void {
  const applied = messageHandlerActions.applyNext();
  if (applied) {
    messageHandlerActions.setupApplyTimer();
  }
}
