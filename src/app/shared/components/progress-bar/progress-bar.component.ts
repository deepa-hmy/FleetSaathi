import { Component, Input } from '@angular/core';
// import { BackendService } from '../../services/backend.service';
import { ValidationService } from '../../services/validation.service';

@Component({
  selector: 'app-progress-loader-bar',
  templateUrl: './progress-bar.component.html',
  styleUrls: ['./progress-bar.component.scss']
})
export class ProgressBarComponent {
  @Input() loaderMessage: any;
  constructor(public loaderService: ValidationService) { }

}
