import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { CompanyMasterRoutingModule } from './company-master-routing.module';
import { CompanyMasterComponent } from './company-master.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [CompanyMasterComponent],
  imports: [CommonModule, CompanyMasterRoutingModule, SharedModule],
})
export class CompanyMasterModule {}
