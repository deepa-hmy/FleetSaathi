import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FuelStatementUploadListComponent } from './fuel-statement-upload-list.component';

const routes: Routes = [{ path: '', component: FuelStatementUploadListComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FuelEntryRoutingModule {}
