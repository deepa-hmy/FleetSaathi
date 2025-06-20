import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AssignPetroCardComponent } from './assign-petro-card.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { AssignPetroCardRoutingModule } from './assign-petro-card-routing.module';

@NgModule({
  declarations: [AssignPetroCardComponent],
  imports: [CommonModule, SharedModule, AssignPetroCardRoutingModule],
})
export class AssignPetroCardModule {}
