import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Editor, Toolbar } from 'ngx-editor';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { TyreSaleService } from '../tyre-sale.service';
import { TyreSell } from 'src/app/shared/interfaces/tyre/tyre-sale';
import { TyreRetreadingService } from '../../tyre-retreading/tyre-retreading.service';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-tyre-sale-form',
  templateUrl: './tyre-sale-form.component.html',
  styleUrls: ['./tyre-sale-form.component.scss']
})
export class TyreSaleFormComponent {

  action: string;
  showLoader = false;
  TyreSaleForm: FormGroup;
  editor: Editor;
  html: '';
  toolbar: Toolbar = [
    // default value
    ['bold', 'italic'],
    ['underline', 'strike'],
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear'],
  ];

  hasChange: boolean;
  today = new Date();
  tyreEntry: TyreEntry[];
  currentactivityObjData: any
  filteredTyreEntry: TyreEntry[];
  filteredCustomerName: any[];
  customers: TyreSell[];
  tyreSaleConditions = [
    { value: 'new', viewValue: 'New' },
    { value: 'used', viewValue: 'Used' },
    { value: 'retreaded', viewValue: 'Retreaded' }
  ];
  filteredSaleCondition: any[] = this.tyreSaleConditions;

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreSaleFormComponent>,
    public dialog: MatDialog,
    public tyreSaleService: TyreSaleService,
    public tyreRetreadingService: TyreRetreadingService,
    private tyreEntryService: TyreEntryService,
    private validationService: ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.TyreSaleForm = this.fb.group({
      customerName: [null, Validators.compose([Validators.required])],
      contactNumber: [null, [Validators.required, Validators.min(0)]],
      saleDate: [new Date(), Validators.compose([Validators.required])],
      tyre: [null, Validators.compose([Validators.required])],
      salePrice: [null, Validators.compose([Validators.required])],
      saleCondition: [null, Validators.compose([Validators.required])],
      notes: [null]
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();
    if (this.data.action === 'edit') {
      setTimeout(() => {
        this.currentactivityObjData = this.TyreSaleForm.value
      }, 500);
      this.action = 'edit';
      this.tyreSaleService
        .getTyreSale(this.data.id)
        .then((TyreSale: DocumentData | null) => {
          if (!TyreSale) {
            this.toasterService.error('Tyre Sale Entry not found');
          }
          console.log("data", TyreSale);

          this.formatDates(TyreSale);
          this.TyreSaleForm.patchValue(TyreSale as any);
          const tyre = this.data.tyreEntry.find(
            (x: any) => x.id == TyreSale!['tyre']
          )?.tyreId;
          this.TyreSaleForm.patchValue({ tyre: tyre });
          const saleCondition = this.tyreSaleConditions.find((x: any) => x.value == TyreSale!['saleCondition'])?.viewValue;
          this.TyreSaleForm.patchValue({ saleCondition });
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.tyreSaleService
        .getTyreSale(this.data.id)
        .then((TyreSale: DocumentData | null) => {
          if (!TyreSale) {
            this.toasterService.error('Tyre Sale Entry not found');
          }
          this.formatDates(TyreSale);
          this.TyreSaleForm.patchValue(TyreSale as any);
          const tyre = this.data.tyreEntry.find(
            (x: any) => x.id == TyreSale!['tyre']
          )?.tyreId;
          this.TyreSaleForm.patchValue({ tyre: tyre });
          this.TyreSaleForm.disable();
          this.hasChange = false;
        });
    }
    // this.tyreEntry = this.data.tyreEntry;

    this.getTyreEntries()
    this.fetchCustomers();
  }

  getTyreEntries() {
    this.tyreEntryService.getFilteredTyreEntry("Active").subscribe(data => {
      console.log("tyres", data);

      this.tyreEntry = data as TyreEntry[];
      this.filteredTyreEntry = data as TyreEntry[];

    });
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {

    if (this.data.action === 'create') {
      setTimeout(() => {

        this.autoInput1?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.TyreSaleForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'tyre') {
      const tyre = this.tyreEntry.find((x: any) => x.id == tempValue)?.tyreId;
      this.TyreSaleForm.patchValue({ tyre: tyre });
    }
    if (controlName === 'customerName') {
      this.TyreSaleForm.patchValue({ customerName: tempValue });
    }
    // if (controlName === 'saleCondition') {
    //   const saleCondition = this.tyreSaleConditions.find((x: any) => x.value == tempValue)?.viewValue;
    //   this.TyreSaleForm.patchValue({ saleCondition: saleCondition });
    // }
  }

  public filterTyre(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredTyreEntry = this.tyreEntry.filter(option => option.id.toLowerCase().includes(filterValue));
  }

  public filterCustomerName(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredCustomerName = this.customers.filter(option => option.customerName.toLowerCase().includes(filterValue));
  }

  public filterSaleCondition(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredSaleCondition = this.tyreSaleConditions.filter(option => option.value.toLowerCase().includes(filterValue));
  }

  formatDates(tyreRetreading: any) {
    tyreRetreading!['saleDate'] = tyreRetreading!['saleDate'] && tyreRetreading!['saleDate'] instanceof Timestamp
      ? tyreRetreading!['saleDate'].toDate()
      : tyreRetreading!['saleDate'],
      'dd/MM/yyyy',
      'en-US';
  }
  // formatDates(tyreRetreading: any) {
  //   tyreRetreading!['saleDate'] = !!tyreRetreading!['saleDate']
  //     ? tyreRetreading!['saleDate'].toDate()
  //     : null;
  // }

  submitTyreSaleForm() {
    let newactivityObjData = JSON.parse(JSON.stringify(this.TyreSaleForm.value));
    console.log("data", this.TyreSaleForm.value);

    this.showLoader = true;
    if (this.action === 'create') {
      this.createTyreSale();
    } else if (this.action === 'edit') {
      this.updateTyreSale(newactivityObjData);
    }
  }

  createTyreSale() {
    const payload: TyreSell = this.TyreSaleForm.value;
    payload.saleCondition = this.tyreSaleConditions.find((x: any) => x.viewValue == payload.saleCondition)?.value as string;
    const tyre = this.tyreEntry.find((x: any) => x.tyreId == payload.tyre);
    payload.tyre = tyre?.id as string
    //payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;
    this.tyreSaleService
      // .createTyreSale(<TyreSell>this.TyreSaleForm.value)
      .createTyreSale(<TyreSell>payload, tyre?.tyreId)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreSaleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updateTyreSale(newactivityObjData: any) {
    console.log("formData", this.TyreSaleForm.value);

    this.showLoader = true;
    const payload: TyreSell = this.TyreSaleForm.value;
    payload.saleCondition = this.tyreSaleConditions.find((x: any) => x.viewValue == payload.saleCondition)?.value as string;
    // payload.tyre = this.data.tyreEntry.find((x: any) => x.tyreId == payload.tyre)?.id as string;
    const tyre = this.tyreEntry.find((x: any) => x.tyreId == payload.tyre);
    payload.tyre = tyre?.id as string
    this.tyreSaleService
      // .updateTyreSale(this.data.id, <TyreSell>this.TyreSaleForm.value)
      .updateTyreSale(this.data.id, <TyreSell>payload, newactivityObjData, this.currentactivityObjData, tyre?.tyreId)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreSaleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetTyreSaleForm() {
    this.TyreSaleForm.reset();
  }

  close(status?: string) {
    if (this.hasChange) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }


  OpenActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    Page: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'EntryPage',
      DocId: this.data.id,
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  fetchCustomers() {
    this.tyreSaleService.getCustomersForTyreSale().subscribe(data => {
      this.customers = data as TyreSell[];
    });
  }

  checkInvalidDepartment(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }
}
