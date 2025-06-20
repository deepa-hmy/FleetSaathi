import { Component } from '@angular/core';
import { FormControl } from '@angular/forms';
import { TooltipPosition } from '@angular/material/tooltip';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidenev',
  templateUrl: './sidenev.component.html',
  styleUrls: ['./sidenev.component.scss'],
})
export class SidenevComponent {
  isExpanded = true;
  showSubmenu = false;
  isShowing = false;
  showSubSubMenu = false;
  positionOptions: TooltipPosition = 'left';
  position = new FormControl(this.positionOptions);
  name: string | undefined;

  constructor(private _router: Router) {}

  mouseenter() {
    if (!this.isExpanded) {
      this.isShowing = true;
    }
  }

  gotoPage(eve: any) {
    this._router.navigate([eve]);
  }

  mouseleave() {
    if (!this.isExpanded) {
      this.isShowing = false;
    }
  }

  changeExpendHandler() {
    this.isExpanded = !this.isExpanded;
  }
}
