import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Observable, startWith } from 'rxjs';
import { map } from 'rxjs/operators';
import { DocumentService } from 'src_old/app/shared/services/document.service';

@Component({
  selector: 'app-vms-dropdown',
  templateUrl: './vms-dropdown.component.html',
  styleUrls: ['./vms-dropdown.component.scss'],
})
export class VmsDropdownComponent {
  @Input() label: string | undefined;
  @Output() changeEvent = new EventEmitter<any>();
  myControl = new FormControl();
  userOptions: any[] = [];

  filteredOptions$: Observable<any[]> | undefined;

  constructor(private documentService: DocumentService) {
    this.documentService.getDropdownList('vehicle_type').subscribe(res => {
      this.userOptions = res;
    });
  }

  ngOnInit() {
    this.filteredOptions$ = this.myControl.valueChanges.pipe(
      startWith({} as any),
      map(user => (user && typeof user === 'object' ? user.name : user)),
      map((name: string) =>
        name ? this.filter(name) : this.userOptions.slice()
      )
    );
  }

  filter(name: string): any[] {
    return this.userOptions.filter(
      option => option.name.toLowerCase().indexOf(name.toLowerCase()) === 0
    );
  }

  displayFn(user: any): string {
    return user ? user.name : '';
  }

  updateSelectedOption(event: any) {
    this.changeEvent.emit(event.option.value);
  }
}
