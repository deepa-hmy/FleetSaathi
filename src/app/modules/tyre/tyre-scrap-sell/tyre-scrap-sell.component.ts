import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTabChangeEvent } from '@angular/material/tabs';
export const MY_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
  },
};
@Component({
  selector: 'app-tyre-scrap-sell',
  templateUrl: './tyre-scrap-sell.component.html',
  styleUrls: ['./tyre-scrap-sell.component.scss']
})
export class TyreScrapSellComponent {
  selectedIndex = 0;
  constructor(public dialog: MatDialog) {}
  
  onTabSelectionChange(event: MatTabChangeEvent): void {
    this.selectedIndex = event.index;
  }

}
