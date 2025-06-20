import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetroCardComponent } from './petro-card.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { PetroCardRoutingModule } from './petro-card-routing.module';
import { PetroCardFormComponent } from './petro-card-form/petro-card-form.component';

@NgModule({
  declarations: [PetroCardComponent, PetroCardFormComponent],
  imports: [CommonModule, SharedModule, PetroCardRoutingModule],
})
export class PetroCardModule {}
