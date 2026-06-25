import { getRecordKeys } from '@consensus-simulator/core/qol';

export type Transitions<
  State extends PropertyKey,
  Event extends PropertyKey
> = Readonly<Partial<Record<State, Readonly<Partial<Record<Event, State>>>>>>;

export function findAvailableTransitions<
  State extends PropertyKey,
  Event extends PropertyKey
>(
  transitions: Transitions<State, Event>,
  currentState: State
): ReadonlyArray<Event> {
  const transitionsFromCurrent = transitions[currentState];
  if (!transitionsFromCurrent) {
    return [];
  }
  return getRecordKeys(transitionsFromCurrent);
}
