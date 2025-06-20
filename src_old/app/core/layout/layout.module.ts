import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SharedModule } from 'src_old/app/shared/shared.module';
import { HeaderComponent } from './header/header.component';
import { SidenevComponent } from './sidenev/sidenev.component';
import { BreadcrumbComponent } from './breadcrumb/breadcrumb.component';

const components = [HeaderComponent, SidenevComponent, BreadcrumbComponent];

@NgModule({
  declarations: components,
  imports: [CommonModule, RouterModule, SharedModule],
  exports: components,
})
export class LayoutModule {}
