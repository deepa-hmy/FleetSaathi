import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  breadcrumbs = [{ label: 'Dashboard', url: 'dashboard' }];
  label = 'Label';
  changeEvent(event: any) {
    console.log(event);
  }
}
