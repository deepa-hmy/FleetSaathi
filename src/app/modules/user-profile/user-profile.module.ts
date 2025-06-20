import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { UserProfileRoutingModule } from './user-profile-routing.module';
import { UserProfileComponent } from './user-profile.component';
import { UserProfileFormComponent } from './user-profile-form/user-profile-form.component';
import { PersonalInfoComponent } from './personal-info/personal-info.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [
    UserProfileComponent,
    UserProfileFormComponent,
    PersonalInfoComponent,
  ],
  imports: [CommonModule, UserProfileRoutingModule, SharedModule],
})
export class UserProfileModule {}
