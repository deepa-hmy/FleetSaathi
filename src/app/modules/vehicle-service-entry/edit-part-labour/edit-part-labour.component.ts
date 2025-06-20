import { Component, Inject, OnInit } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { PassengerDataModel } from 'src/app/shared/interfaces/trip-schedule';
import { AddPassengerFormComponent } from '../../trip/trip-schedule/add-passenger-form/add-passenger-form.component';

@Component({
  selector: 'app-edit-part-labour',
  templateUrl: './edit-part-labour.component.html',
  styleUrls: ['./edit-part-labour.component.scss']
})
export class EditPartLabourComponent implements OnInit {
  partForm!: FormGroup;
  labourForm!: FormGroup;
  pickUpLocations: string[] = [];
  dropOffLocations: string[] = [];
  availablePickUpLocations: string[] = [];
  availableDropOffLocations: string[] = [];
  passengerData?: PassengerDataModel;
  flag: string = '';

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<AddPassengerFormComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit(): void {
    console.log('Received Data:', this.data);

    this.flag = this.data?.flag || '';

    // Initialize Part Form
    this.partForm = this.fb.group({
      partName: [this.data?.element?.partName || ''],
      description: [this.data?.element?.description || ''],
      cost: [this.data?.element?.rate || 0],
      qty: [this.data?.element?.quantity || 0],
      tax: [this.data?.element?.taxPer || 0],
      taxAmt: [this.data?.element?.taxAmount || 0],
      amount: [this.data?.element?.cost || 0],
    });

    // Initialize Labour Form
    this.labourForm = this.fb.group({
      jobName: [this.data?.element?.jobName ?? ''],
      description: [this.data?.element?.description ?? ''],
      cost: [this.data?.element?.labourCost ?? 0],
      time: [this.data?.element?.estimationTime ?? 0],
      tax: [this.data?.element?.taxPer ?? 0],
      taxAmt: [
        parseFloat(((this.data?.element?.labourCost ?? 0) * ((this.data?.element?.taxPer ?? 0) / 100)).toFixed(2))
      ],
      amount: [
        parseFloat(
          ((this.data?.element?.labourCost ?? 0) + ((this.data?.element?.labourCost ?? 0) * ((this.data?.element?.taxPer ?? 0) / 100)))
            .toFixed(2)
        )
      ]
    });
  }

  calculateTaxAmt(): void {

    if (this.flag === 'part') {
      const rate = parseFloat(this.partForm.controls['cost'].value) || 0;
      const percentage = parseFloat(this.partForm.controls['tax'].value) || 0;
      const quantity = parseFloat(this.partForm.controls['qty'].value) || 1;

      const taxAmt = (rate * (percentage / 100)) * quantity;

      const amt = (rate * quantity) + taxAmt;

      this.partForm.controls['amount'].setValue(amt.toFixed(2)); // Format to 2 decimal places
      this.partForm.controls['taxAmt'].setValue(taxAmt.toFixed(2)); // Format to 2 decimal places
    } else {
      console.log("inside the else");

      const cost = parseFloat(this.labourForm.controls['cost'].value) || 0;
      const percentage = parseFloat(this.labourForm.controls['tax'].value) || 0;
      // const quantity = parseFloat(this.partForm.controls['qty'].value) || 1;

      const taxAmt = cost * (percentage / 100);

      const amt = cost + (cost * (percentage / 100))

      this.labourForm.controls['taxAmt'].setValue(taxAmt.toFixed(2))
      this.labourForm.controls['amount'].setValue(amt.toFixed(2)); // Format to 2 decimal places
    }
  }


  /**
   * Handles form submission based on the selected flag (part/labour).
   */
  UpdateEntry(): void {
    if (this.flag === 'part' && this.partForm.valid) {
      this.closeDialog(this.partForm.value);
    } else if (this.labourForm.valid) {
      this.closeDialog(this.labourForm.value);
    }
  }

  /**
   * Closes the dialog and returns the updated form data.
   * @param details - Updated form details.
   */
  closeDialog(details?: PassengerDataModel): void {
    this.dialogRef.close(details);
  }
}
