import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { SimulationService } from '../_services/simulation.service';
import { ButtonComponent } from '../../../shared/button/button.component';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-sim-controls',
  templateUrl: './sim-controls.component.html',
  styleUrls: ['./sim-controls.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, NgClass],
})
export class SimControlsComponent {
  private readonly simulationService = inject(SimulationService);
  protected readonly isRunning = computed(() =>
    this.simulationService.keepRunning$()
  );
  protected readonly speed = signal<number>(1);
  protected readonly ticks = signal<number>(1);

  protected play(): void {
    this.simulationService.startRunningConstantly();
  }

  protected pause(): void {
    this.simulationService.stopRunningConstantly();
  }

  protected increaseSpeed(): void {
    this.speed.update((speed) => (speed > 1000 ? speed : speed * 2));
  }

  protected decreaseSpeed(): void {
    this.speed.update((speed) => (speed < 0.001 ? speed : speed / 2));
  }

  protected runUntilEvent(): void {
    this.simulationService.runUntilEvent();
  }

  protected increaseTicks(): void {
    this.ticks.update((ticks) => ticks + 1);
  }

  protected decreaseTicks(): void {
    this.ticks.update((ticks) => Math.max(ticks - 1, 1));
  }

  protected runForTicks(): void {
    this.simulationService.runTicks(this.ticks());
  }
}
