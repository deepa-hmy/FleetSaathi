import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ActivityLogRoutingModule } from './activitylog-routing.module';
// import { ActivityLogDetailComponent } from './activitylog-detail/activitylog-detail.component';
import { ActivityLogComponent } from './activitylog.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { ActivityLogDetailComponent } from './activitylog-detail/activitylog-detail.component';
import { ActivityLogUpdateDetailComponent } from './activitylogupdatedetail/activitylogupdatedetail.component';
// import { ActivityLogUpdateDetailComponent, ActivityLogupdatedetailComponent } from './activitylogupdatedetail/activitylogupdatedetail.component';
// import { ActivityLogDetailComponent } from './activitylog-detail/activitylog-detail.component';




@NgModule({
  declarations: [
    ActivityLogDetailComponent,
    ActivityLogComponent,
    ActivityLogUpdateDetailComponent,
    ActivityLogDetailComponent
  ],
  imports: [
    CommonModule,
    ActivityLogRoutingModule,
    SharedModule

  ]
  
})
export class ActivityLogModule { }

