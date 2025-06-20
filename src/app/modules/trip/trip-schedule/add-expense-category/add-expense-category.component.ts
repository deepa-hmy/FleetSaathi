import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { Validators } from 'ngx-editor';
import { TripScheduleService } from '../trip-schedule.service';

@Component({
  selector: 'app-add-expense-category',
  templateUrl: './add-expense-category.component.html',
  styleUrls: ['./add-expense-category.component.scss']
})
export class AddExpenseCategoryComponent implements OnInit {
  addExpenseCategory: FormGroup;

  constructor(
    private fb: FormBuilder,
    public tsService: TripScheduleService,
    public dialogRef: MatDialogRef<AddExpenseCategoryComponent>,
  ) { }

  ngOnInit(): void {
    this.addExpenseCategory = this.fb.group({
      expenseCategoryName: ['', Validators.required]
    });
  }

  submitExpenseCatrgory() {
    if (this.addExpenseCategory.valid) {
      this.close(this.addExpenseCategory.get('expenseCategoryName')?.value);
      this.tsService.addExpenseCategory({ category: this.addExpenseCategory.get('expenseCategoryName')?.value }).then((success) => {
        console.log("data added", success);
      }).catch((err) => {
        console.log("error adding the category", err);

      })
    }
  }

  close(expenseCategoryName: string | undefined) {
    this.dialogRef.close(expenseCategoryName);
  }
}
