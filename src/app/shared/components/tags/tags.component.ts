import { ChangeDetectorRef, Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  MatDialog,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-tags',
  templateUrl: './tags.component.html',
  styleUrls: ['./tags.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
})
export class TagsComponent {
  addOnBlur = true;
  isLoading = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  tags: any[] = [];
  copyData: any[] = [];

  constructor(
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<TagsComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any[]
  ) {
    console.log('get data in model constructor', data);
  }

  ngOnInit() {
    // this.tags = this.data;
    this.copyData = [...this.data];
    this.tags = [...this.copyData];
    this.cdRef.detectChanges();
    this.cdRef.markForCheck();
    this.isLoading = false;
    console.log('get data in model oninit', this.tags, this.isLoading);
  }

  add(event: MatChipInputEvent | any): void {
    const value = (event?.value ?? '').trim();
    if (value && !this.tags.includes(value.toLowerCase())) {
      this.tags.push(value);
    }
    event?.chipInput?.clear?.();
  }

  remove(tag: any): void {
    const index = this.tags.indexOf(tag);
    if (index >= 0) {
      this.tags.splice(index, 1);
    }
  }

  edit(tag: any, event: MatChipEditedEvent | any): void {
    const value = (event?.value ?? '').trim();
    if (!value) {
      this.remove(tag);
      return;
    }
    const index = this.tags.indexOf(tag);
    if (index >= 0) {
      this.tags[index] = value;
    }
  }

  close() {
    this.dialogRef.close();
  }

  save() {
    const clonedData = this.tags;
    this.dialogRef.close(clonedData);
  }
}
