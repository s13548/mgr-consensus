export type Transitions<
  State extends PropertyKey,
  Event extends PropertyKey
> = Readonly<Partial<Record<State, Readonly<Partial<Record<Event, State>>>>>>;
