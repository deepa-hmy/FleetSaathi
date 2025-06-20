import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Inject,
} from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';

@Component({
  selector: 'app-tags',
  templateUrl: './tags.component.html',
  styleUrls: ['./tags.component.scss'],
  // standalone: true,
  // changeDetection: ChangeDetectionStrategy.OnPush,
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

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value && !this.tags.includes(value.toLowerCase())) {
      this.tags.push(value);
    }
    event.chipInput?.clear();
  }

  remove(tag: any): void {
    const index = this.tags.indexOf(tag);
    if (index >= 0) {
      this.tags.splice(index, 1);
    }
  }

  edit(tag: any, event: MatChipEditedEvent) {
    const value = event.value.trim();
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
