import { Component, inject, output, viewChild } from '@angular/core';
import { ButtonComponent } from '../../shared/button/button.component';
import { DialogComponent } from '../../shared/dialog/dialog.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SimulatorFactory } from '../simulation-viewer/_services/simulator-factory.service';
import { SimulationService } from '../simulation-viewer/_services/simulation.service';
import { ErrorsService } from '../simulation-viewer/_services/errors.service';

@Component({
  selector: 'app-new-simulation-dialog',
  templateUrl: './new-simulation-dialog.component.html',
  styleUrls: ['./new-simulation-dialog.component.scss'],
  imports: [ButtonComponent, DialogComponent, ReactiveFormsModule, FormsModule],
})
export class NewSimulationDialogComponent {
  public readonly createRequested = output<void>();
  protected selectedStateMachineType: 'kv' | 'fsm' | null = null;
  private readonly simulatorFactory = inject(SimulatorFactory);
  private readonly simulationService = inject(SimulationService);
  private readonly errorsService = inject(ErrorsService);
  private readonly dialogComponent = viewChild.required(DialogComponent);

  public open(): void {
    this.dialogComponent().open();
  }

  protected onCreateClick(): void {
    if (!this.createSimulator()) {
      return;
    }
    this.dialogComponent().close();
  }

  private createSimulator(): boolean {
    this.simulationService.reset();
    this.errorsService.reset();
    this.createRequested.emit();

    const stateMachine = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createStateMachine(this.selectedStateMachineType)
    );
    const consensusHandler = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createConsensusHandler()
    );
    if (!stateMachine || !consensusHandler) {
      return false;
    }
    const simulator = this.errorsService.doWithErrorHandling(() =>
      this.simulatorFactory.createSimulator(consensusHandler, stateMachine)
    );
    if (!simulator) {
      return false;
    }
    this.simulationService.setSimulator(simulator);
    return true;
  }
}
