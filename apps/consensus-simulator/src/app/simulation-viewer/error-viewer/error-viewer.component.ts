import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ErrorsService } from '../_services/errors.service';

@Component({
  selector: 'app-error-viewer',
  templateUrl: './error-viewer.component.html',
  styleUrls: ['./error-viewer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorViewerComponent {
  protected readonly errorsService = inject(ErrorsService);
}
