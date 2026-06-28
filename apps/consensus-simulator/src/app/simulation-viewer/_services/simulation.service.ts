import { inject, Injectable, signal } from '@angular/core';
import { SimulatorWithUiConfig } from './simulation.model';
import { ErrorsService } from './errors.service';

/**
 * Stores a simulator with UI config.
 * Exposes signals for UI.
 * Exposes methods for interacting with the simulator.
 */
@Injectable()
export class SimulationService {
  private readonly errorsService = inject(ErrorsService);
  private readonly simulatorWithUiConfig =
    // todo: something better than 'any'?
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    signal<SimulatorWithUiConfig<any, any, any> | null>(null);
  private readonly keepRunning = signal(false);
  public readonly keepRunning$ = this.keepRunning.asReadonly();

  public readonly simulatorWithUiConfig$ =
    this.simulatorWithUiConfig.asReadonly();

  public setSimulator(simulator: SimulatorWithUiConfig<any, any, any>): void {
    this.keepRunning.set(false);
    this.simulatorWithUiConfig.set(simulator);
  }

  public reset(): void {
    this.keepRunning.set(false);
    this.simulatorWithUiConfig.set(null);
  }

  public runUntilEvent(): void {
    const simulatorWithUiConfig = this.simulatorWithUiConfig();
    this.errorsService.doWithErrorHandling(() =>
      simulatorWithUiConfig?.simulator?.doTicks({
        type: 'until-next-event',
        maxTicks: 10000,
      })
    );
  }

  public runTicks(ticks: number): void {
    const simulatorWithUiConfig = this.simulatorWithUiConfig();
    this.errorsService.doWithErrorHandling(() =>
      simulatorWithUiConfig?.simulator?.doTicks({ type: 'ticks', ticks })
    );
  }

  public startRunningConstantly(): void {
    this.keepRunning.set(true);
    this.runConstantly();
  }

  public stopRunningConstantly(): void {
    this.keepRunning.set(false);
  }

  private runConstantly(): void {
    window.setTimeout(() => {
      if (!this.keepRunning()) {
        return;
      }
      this.runTicks(1);
      this.runConstantly();
    }, 10);
  }
}
