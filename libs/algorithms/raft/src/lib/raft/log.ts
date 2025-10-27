export interface LogEntry<Event> {
  readonly term: number;
  readonly event: Event;
}

export class Log<Event> {
  private readonly entries: LogEntry<Event>[] = [];
  private beforeEntries: BeforeEntries = {
    index: 0,
    term: 0,
  };
  private commitIndex = 0;
  private appliedIndex = 0;

  public getLastLogIndex(): number {
    return this.beforeEntries.index + this.entries.length;
  }

  public getLastLogTerm(): number {
    return (
      this.entries[this.entries.length - 1]?.term ?? this.beforeEntries.term
    );
  }

  public getTerm(index: number): number | null {
    throwIfValueInvalid(index, 'index');
    if (index > this.beforeEntries.index) {
      const entryIdx = index - this.beforeEntries.index - 1;
      return this.entries[entryIdx]?.term ?? null;
    } else if (index === this.beforeEntries.index) {
      return this.beforeEntries.term;
    } else {
      throw new Error(`Index ${index} is out of range`);
    }
  }

  public getEvent(index: number): Event | null {
    throwIfValueInvalid(index, 'index');
    if (index > this.beforeEntries.index) {
      const entryIdx = index - this.beforeEntries.index - 1;
      return this.entries[entryIdx]?.event ?? null;
    } else {
      throw new Error(`Index ${index} is out of range`);
    }
  }

  public getEntriesRange(fromIndex: number, toIndex: number): ReadonlyArray<LogEntry<Event>> {
    throwIfValueInvalid(fromIndex, 'index');
    throwIfValueInvalid(toIndex, 'index');
    if (fromIndex <= this.beforeEntries.index) {
      throw new Error(`From index ${fromIndex} is out of range`);
    }
    if (fromIndex > toIndex) {
      throw new Error(`From index ${fromIndex} is greater than to index ${toIndex}`);
    }
    const lastLogIndex = this.getLastLogIndex();
    if (toIndex > lastLogIndex) {
      throw new Error(`To index ${toIndex} is greater than last log index ${lastLogIndex}`);
    }
    const fromEntryIdx = fromIndex - this.beforeEntries.index - 1;
    const toEntryIdx = toIndex - this.beforeEntries.index - 1;
    return this.entries.slice(fromEntryIdx - 1, toEntryIdx + 1);
  }

  public getCommitIndex(): number {
    return this.commitIndex;
  }

  public getAppliedIndex(): number {
    return this.appliedIndex;
  }

  public append(event: Event, term: number): void {
    throwIfValueInvalid(term, 'term');
    this.entries.push({ event, term });
  }

  public deleteLastEntry(): void {
    if (this.getLastLogIndex() <= this.getCommitIndex()) {
      throw new Error('Cannot delete last entry - already committed');
    }
    if (this.entries.length === 0) {
      throw new Error('Cannot delete last entry - log is empty');
    }
    this.entries.pop();
  }

  public commit(newCommitIndex: number): boolean {
    throwIfValueInvalid(newCommitIndex, 'index');
    const oldCommitIndex = this.commitIndex;
    if (newCommitIndex < oldCommitIndex) {
      throw new Error(
        `Cannot commit - invalid commit index [newCommitIndex(${newCommitIndex}) < oldCommitIndex(${oldCommitIndex})]`
      );
    } else if (newCommitIndex === oldCommitIndex) {
      return false;
    } else {
      const lastLogIndex = this.getLastLogIndex();
      if (newCommitIndex > lastLogIndex) {
        throw new Error(
          `Cannot commit - invalid commit index [newCommitIndex(${newCommitIndex}) > lastLogIndex(${lastLogIndex})]`
        );
      }
      this.commitIndex = newCommitIndex;
      return true;
    }
  }

  public markApplied(newAppliedIndex: number): boolean {
    throwIfValueInvalid(newAppliedIndex, 'index');
    const oldAppliedIndex = this.appliedIndex;
    if (newAppliedIndex < oldAppliedIndex) {
      throw new Error(
        `Cannot mark applied - invalid applied index [newAppliedIndex(${newAppliedIndex}) < oldAppliedIndex(${oldAppliedIndex})]`
      );
    } else if (newAppliedIndex === oldAppliedIndex) {
      return false;
    } else {
      const commitIndex = this.getCommitIndex();
      if (newAppliedIndex > commitIndex) {
        throw new Error(
          `Cannot mark applied - invalid applied index [newAppliedIndex(${newAppliedIndex}) > commitIndex(${commitIndex})]`
        );
      }
      this.appliedIndex = newAppliedIndex;
      return true;
    }
  }
}

type BeforeEntries = {
  readonly term: number;
  readonly index: number;
};

function throwIfValueInvalid(value: number, valueName: 'index' | 'term'): void {
  if (!Number.isInteger(value)) {
    throw new Error(`Value of "${valueName}" must be an integer, was ${value}`);
  }
  if (value < 0) {
    throw new Error(
      `Value of "${valueName}" must be a non-negative number, was ${value}`
    );
  }
}
