export class Clock {
  private ticksElapsed = 0;
  private timers: InternalTimer[] = [];

  public constructor() {
    setInterval(() => this.tick(), 100);
  }

  public getTicksElapsed(): number {
    return this.ticksElapsed;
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

  private tick(): void {
    this.ticksElapsed++;
    let anyExecuted: boolean;
    do {
      const findSmallestResult = findSmallest(this.timers, this.ticksElapsed);
      this.timers = [...findSmallestResult.others];
      findSmallestResult.timer?.execute();
      anyExecuted = findSmallestResult.timer != null;
    } while (anyExecuted);
  }
}

function findSmallest(
  timers: ReadonlyArray<InternalTimer>,
  maxExecuteAt: number
): FindSmallestResult {
  const smallest: InternalTimer | null = timers
    .filter((t) => t.executeAtTick <= maxExecuteAt)
    .reduce(
      (prev: InternalTimer | null, current: InternalTimer) =>{
        if (prev == null) {
          return current;
        }
        if (current.executeAtTick < prev.executeAtTick) {
          return current;
        }
        return prev;
      },
      null
    );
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

export type TimerActions = () => void;

export interface Timer {
  readonly cancel: () => void;
}
