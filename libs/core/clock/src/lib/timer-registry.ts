export interface TimerRegistry {
  readonly subRegistry: (id: string) => TimerSubRegistry;
}

export interface TimerSubRegistry {
  readonly subRegistry: (id: string) => TimerSubRegistry;
  readonly register: <T>(id: string, action: (param: T) => void) => Timer<T>;
}

export interface Timer<T> {
  readonly schedule: (delay: number, param: T) => void;
  readonly cancelAll: () => void;
  readonly anyWaiting: () => boolean;
}
