import { TicksToRun, Timer, TimerActions } from './model';
import { Observable, Subject } from 'rxjs';

export class Clock {
  private readonly tickEventSubject = new Subject<TickEvent>();
  private ticksElapsed = 0;
  private timers: InternalTimer[] = [];

  public getTicksElapsed(): number {
    return this.ticksElapsed;
  }

  public getEvents(): Observable<TickEvent> {
    return this.tickEventSubject.asObservable();
  }

  public doTicks(ticksToRun: TicksToRun): void {
    switch (ticksToRun.type) {
      case 'ticks': {
        for (let i = 0; i < ticksToRun.ticks; i++) {
          this.tick();
        }
        return;
      }
      case 'until-next-event': {
        for (let i = 0; i < ticksToRun.maxTicks; i++) {
          const anyExecuted = this.tick();
          if (anyExecuted) {
            return;
          }
        }
        return;
      }
    }
  }

  public rerunCurrentTick(): void {
    this.runCurrentTick();
  }

  public startTimer(delay: number, action: TimerActions): Timer {
    const timer: InternalTimer = {
      executeAtTick: this.ticksElapsed + delay,
      execute: action,
      cancel: () => {
        this.timers = this.timers.filter((t) => t !== timer);
      },
    };
    this.timers.push(timer);
    return timer;
  }

  private tick(): boolean {
    this.ticksElapsed++;
    return this.runCurrentTick();
  }

  private runCurrentTick(): boolean {
    this.tickEventSubject.next({ type: 'tick', timestamp: this.ticksElapsed });
    let anyExecuted = false;
    let anyExecutedInIteration: boolean;
    do {
      const findSmallestResult = findSmallest(this.timers, this.ticksElapsed);
      this.timers = [...findSmallestResult.others];
      findSmallestResult.timer?.execute();
      anyExecutedInIteration = findSmallestResult.timer != null;
      if (anyExecutedInIteration) {
        anyExecuted = true;
      }
    } while (anyExecutedInIteration);
    return anyExecuted;
  }
}

function findSmallest(
  timers: ReadonlyArray<InternalTimer>,
  maxExecuteAt: number
): FindSmallestResult {
  const smallest: InternalTimer | null = timers
    .filter((t) => t.executeAtTick <= maxExecuteAt)
    .reduce((prev: InternalTimer | null, current: InternalTimer) => {
      if (prev == null) {
        return current;
      }
      if (current.executeAtTick < prev.executeAtTick) {
        return current;
      }
      return prev;
    }, null);
  return {
    timer: smallest,
    others: timers.filter((t) => t !== smallest),
  };
}

interface FindSmallestResult {
  readonly timer: InternalTimer | null;
  readonly others: ReadonlyArray<InternalTimer>;
}

interface InternalTimer extends Timer {
  readonly executeAtTick: number;
  readonly execute: TimerActions;
}

export type TickEvent = {
  readonly type: 'tick';
  readonly timestamp: number;
};
