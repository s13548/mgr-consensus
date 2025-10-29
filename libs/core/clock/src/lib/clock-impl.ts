import { Observable, Subject } from 'rxjs';
import { Timer, TimerRegistry, TimerSubRegistry } from './timer-registry';
import { Clock, TickEvent, TicksToRun } from './clock';

export function createClock(): Clock & TimerRegistry {
  return new ClockImpl();
}

class ClockImpl implements Clock, TimerRegistry {
  private readonly tickEventSubject = new Subject<TickEvent>();
  private ticksElapsed = 0;
  private registeredTimers: TimerFullId[] = [];
  private scheduledTimers: InternalTimer<unknown>[] = [];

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

  public subRegistry(id: string): TimerSubRegistry {
    return this.createTimerSubRegistry([id]);
  }

  private createTimerSubRegistry(fullParentId: TimerFullId): TimerSubRegistry {
    return {
      subRegistry: (id: string) =>
        this.createTimerSubRegistry([...fullParentId, id]),
      register: <T>(id: string, action: (param: T) => void) =>
        this.register(fullParentId, id, action),
    };
  }

  public register<T>(
    fullParentId: TimerFullId,
    id: string,
    action: (param: T) => void
  ): Timer<T> {
    const fullId: TimerFullId = [...fullParentId, id];
    const alreadyRegistered = this.registeredTimers.some(
      (timerFullId: TimerFullId) => fullIdEqual(timerFullId, fullId)
    );
    if (alreadyRegistered) {
      throw new Error(`Timer with id ${fullId.join('.')} already registered`);
    }
    const timer: Timer<T> = {
      schedule: (delay: number, param: T) => {
        this.startTimer(fullId, delay, action, param);
      },
      cancelAll: () => this.cancelTimer(fullId),
      anyWaiting: () =>
        this.scheduledTimers.some((t: InternalTimer<unknown>) =>
          fullIdEqual(t.fullId, fullId)
        ),
    };
    this.registeredTimers.push(fullId);
    return timer;
  }

  private startTimer<T>(
    fullId: TimerFullId,
    delay: number,
    action: (param: T) => void,
    param: T
  ): void {
    const internalTimer: InternalTimer<T> = {
      fullId,
      executeAtTick: this.ticksElapsed + delay,
      param,
      execute: action,
    };
    this.scheduledTimers.push(internalTimer as InternalTimer<unknown>);
  }

  private cancelTimer(fullId: TimerFullId): void {
    this.scheduledTimers = this.scheduledTimers.filter(
      (t: InternalTimer<unknown>) => !fullIdEqual(t.fullId, fullId)
    );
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
      const findSmallestResult = findSmallest(
        this.scheduledTimers,
        this.ticksElapsed
      );
      this.scheduledTimers = [...findSmallestResult.others];
      if (findSmallestResult.timer) {
        executeInternalTimer(findSmallestResult.timer);
      }
      anyExecutedInIteration = findSmallestResult.timer != null;
      if (anyExecutedInIteration) {
        anyExecuted = true;
      }
    } while (anyExecutedInIteration);
    return anyExecuted;
  }
}

function findSmallest(
  timers: ReadonlyArray<InternalTimer<unknown>>,
  maxExecuteAt: number
): FindSmallestResult {
  const smallest: InternalTimer<unknown> | null = timers
    .filter((t) => t.executeAtTick <= maxExecuteAt)
    .reduce(
      (
        prev: InternalTimer<unknown> | null,
        current: InternalTimer<unknown>
      ) => {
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

type TimerFullId = ReadonlyArray<string>;

interface FindSmallestResult {
  readonly timer: InternalTimer<unknown> | null;
  readonly others: ReadonlyArray<InternalTimer<unknown>>;
}

type InternalTimer<T> = {
  readonly fullId: TimerFullId;
  readonly executeAtTick: number;
  readonly param: T;
  readonly execute: (param: T) => void;
};

function executeInternalTimer<T>(internalTimer: InternalTimer<T>): void {
  internalTimer.execute(internalTimer.param);
}

function fullIdEqual(fullIdA: TimerFullId, fullIdB: TimerFullId): boolean {
  if (fullIdA === fullIdB) return true;
  if (fullIdA == null || fullIdB == null) return false;
  if (fullIdA.length !== fullIdB.length) return false;
  for (let i = 0; i < fullIdA.length; ++i) {
    if (fullIdA[i] !== fullIdB[i]) return false;
  }
  return true;
}
