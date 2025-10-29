import { Observable } from 'rxjs';

export interface ReadonlyClock {
  readonly getTicksElapsed: () => number;
}

export interface Clock extends ReadonlyClock {
  readonly getEvents: () => Observable<TickEvent>;
  readonly doTicks: (ticksToRun: TicksToRun) => void;
  readonly rerunCurrentTick: () => void;
}

export type TickEvent = {
  readonly type: 'tick';
  readonly timestamp: number;
};

export type TicksToRun =
  | { readonly type: 'ticks'; readonly ticks: number }
  | { readonly type: 'until-next-event'; readonly maxTicks: number };
