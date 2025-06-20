import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DownloadsComponent } from './downloads/downloads.component';
import { UserAccountComponent } from './user-account.component';

const routes: Routes = [
  { path: '', component: UserAccountComponent },
  { path: 'downloads', component: DownloadsComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UserAccountRoutingModule {}
