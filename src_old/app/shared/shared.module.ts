import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from './material/material.module';
import { WindowService } from './services/window.service';
import { ToasterService } from './services/toaster.service';

@NgModule({
  declarations: [],
  imports: [CommonModule, MaterialModule],
  exports: [MaterialModule],
  providers: [ToasterService, WindowService],
})
export class SharedModule {}
