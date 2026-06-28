import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SimulationService } from '../_services/simulation.service';
import { ButtonComponent } from '../../../shared/button/button.component';

@Component({
  selector: 'app-sim-controls',
  templateUrl: './sim-controls.component.html',
  styleUrls: ['./sim-controls.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
})
export class SimControlsComponent {
  protected readonly simulationService = inject(SimulationService);
}
