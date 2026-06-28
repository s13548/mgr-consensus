import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { SimulationViewerComponent } from './simulation-viewer/simulation-viewer.component';
import { FormsModule } from '@angular/forms';
import { SimulatorFactory } from './simulation-viewer/_services/simulator-factory.service';
import { SimulationService } from './simulation-viewer/_services/simulation.service';
import { ErrorsService } from './simulation-viewer/_services/errors.service';

@Component({
  imports: [RouterModule, SimulationViewerComponent, FormsModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SimulatorFactory, SimulationService, ErrorsService],
})
export class App {
  protected selectedStateMachineType: 'kv' | 'fsm' | null = null;
  private readonly simulatorFactory = inject(SimulatorFactory);
  private readonly simulationService = inject(SimulationService);
  private readonly errorsService = inject(ErrorsService);
  protected readonly errors = computed(() => this.errorsService.errors$());
  private readonly simulationViewer = viewChild.required(
    SimulationViewerComponent
  );

  protected createSimulator(): void {
    this.simulationService.reset();
    this.errorsService.reset();
    this.simulationViewer().reset();
    const stateMachine = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createStateMachine(this.selectedStateMachineType)
    );
    const consensusHandler = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createConsensusHandler()
    );
    if (!stateMachine || !consensusHandler) {
      return;
    }
    const simulator = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createSimulator(consensusHandler, stateMachine)
    );
    if (!simulator) {
      return;
    }
    this.simulationService.setSimulator(simulator);
  }
}
