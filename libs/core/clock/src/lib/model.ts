export type TimerActions = () => void;

export interface Timer {
  readonly cancel: () => void;
}

export type TicksToRun =
  | { readonly type: 'ticks'; readonly ticks: number }
  | { readonly type: 'until-next-event'; readonly maxTicks: number };
