import { Component, Input } from '@angular/core';
import { Breadcrumb } from 'src_old/app/shared/interfaces/layout';
import { Router } from '@angular/router';

@Component({
  selector: 'app-breadcrumb',
  templateUrl: './breadcrumb.component.html',
  styleUrls: ['./breadcrumb.component.scss'],
})
export class BreadcrumbComponent {
  @Input() breadcrumbs: Breadcrumb[] = [];

  constructor(private router: Router) {}

  gotoPage(eve: Breadcrumb) {
    this.router.navigate([eve.url]);
  }
}
