import { Injectable, signal } from '@angular/core';
import { doWithErrorHandling } from '@consensus-simulator/core/qol';

@Injectable()
export class ErrorsService {
  private readonly errors = signal<ReadonlyArray<Error>>([]);

  public readonly errors$ = this.errors.asReadonly();

  public doWithErrorHandling<T>(job: () => T): T | null {
    return doWithErrorHandling(job, (err) => this.onError(err));
  }

  public reset(): void {
    this.errors.set([]);
  }

  private onError(err: Error): void {
    console.error(err);
    this.errors.update((errors) => [...errors, err]);
  }
}
