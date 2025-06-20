import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-cancel-trip-dialog',
  templateUrl: './cancel-trip-dialog.component.html',
  styleUrls: ['./cancel-trip-dialog.component.scss']
})
export class CancelTripDialogComponent {

  cancelTripForm: FormGroup;
  cancelTripReasons = [
    { value: 'Cancelled by Party', display: 'Cancelled by Party' },
    { value: 'Driver Absent', display: 'Driver Absent' },
    { value: 'Vehicle Breakdown', display: 'Vehicle Breakdown' },
    { value: 'Bad Weather', display: 'Bad Weather' },
    { value: 'Other', display: 'Other' }
  ];
  showCustomReason = false;

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<CancelTripDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit(): void {
    this.cancelTripForm = this.fb.group({
      reason: ['', Validators.required],
      customReason: '',
      remarks:['', Validators.required],
    });

    this.data.reasonLabel = 'Reason for Cancel trip';
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onConfirm(): void {
    if (this.cancelTripForm.valid) {
      const result = {
        endDate: this.cancelTripForm.value.endDate,
        reason: this.cancelTripForm.value.reason === 'Other' ? this.cancelTripForm.value.customReason : this.cancelTripForm.value.reason,
        remarks: this.cancelTripForm.value.remarks
      };
      this.dialogRef.close(result);
    }
  }

  onReasonChange(reason: string): void {
    this.showCustomReason = reason === 'Other';
    if (!this.showCustomReason) {
      this.cancelTripForm.get('customReason')?.setValue('');
    }
  }

  close(): void {
    this.dialogRef.close();
  }
}

