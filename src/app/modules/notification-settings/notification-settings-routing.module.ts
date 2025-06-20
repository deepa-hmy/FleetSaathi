import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationSettingsDashboardComponent } from './notification-settings-dashboard/notification-settings-dashboard.component';
import { RouterModule, Routes } from '@angular/router';
import { NotificationSettingsEditComponent } from './notification-settings-edit/notification-settings-edit.component';

const routes: Routes = [
  { path: 'dashboard', component:  NotificationSettingsDashboardComponent},
  { path: 'edit-notifications', component:  NotificationSettingsEditComponent},
];

@NgModule({
  declarations: [],
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class NotificationSettingsRoutingModule { }
