import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SimulationViewerComponent } from './simulation-viewer/simulation-viewer.component';
import { FormsModule } from '@angular/forms';
import { SimulatorFactory } from './simulation-viewer/_services/simulator-factory.service';
import { SimulationService } from './simulation-viewer/_services/simulation.service';
import { ErrorsService } from './simulation-viewer/_services/errors.service';
import { ButtonComponent } from '../shared/button/button.component';
import { NewSimulationDialogComponent } from './new-simulation-dialog/new-simulation-dialog.component';

@Component({
  imports: [
    RouterModule,
    SimulationViewerComponent,
    FormsModule,
    ButtonComponent,
    NewSimulationDialogComponent,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SimulatorFactory, SimulationService, ErrorsService],
})
export class App {
  private readonly simulationViewer = viewChild.required(
    SimulationViewerComponent
  );

  protected resetViewer(): void {
    this.simulationViewer().reset();
  }
}
