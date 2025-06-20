import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Editor, Toolbar } from 'ngx-editor';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { DocumentData } from '@angular/fire/firestore';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { TyreSellService } from '../tyre-sell.service';
import { TyreSell } from 'src/app/shared/interfaces/tyre/tyre-sale';
@Component({
  selector: 'app-tyre-sell-form',
  templateUrl: './tyre-sell-form.component.html',
  styleUrls: ['./tyre-sell-form.component.scss']
})
export class TyreSellFormComponent {

  action: string;
  showLoader = false;
  TyreSellForm: FormGroup;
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
  filteredTyreEntry: TyreEntry[];
  filteredCustomerName: any[];
  filteredSaleCondition: any[];
  customers: TyreSell[];
  tyreSellConditions = [
    { value: 'new', viewValue: 'New' },
    { value: 'used', viewValue: 'Used' },
    { value: 'retreaded', viewValue: 'Retreaded' }
  ];

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreSellFormComponent>,
    public dialog: MatDialog,
    public tyreSellService: TyreSellService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.TyreSellForm = this.fb.group({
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
      this.action = 'edit';
      this.tyreSellService
        .getTyreSell(this.data.id)
        .then((TyreSell: DocumentData | null) => {
          if (!TyreSell) {
            this.toasterService.error('Tyre Sell Entry not found');
          }
          this.formatDates(TyreSell);
          this.TyreSellForm.patchValue(TyreSell as any);
          const tyre = this.tyreEntry.find(
            (x: any) => x.id == TyreSell!['tyre']
          )?.tyreId;
          this.TyreSellForm.patchValue({ tyre: tyre });
          this.hasChange = false;      
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.tyreSellService
        .getTyreSell(this.data.id)
        .then((TyreSell: DocumentData | null) => {
          if (!TyreSell) {
            this.toasterService.error('Tyre Sell Entry not found');
          }
          this.formatDates(TyreSell);
          this.TyreSellForm.patchValue(TyreSell as any);
          const tyre = this.tyreEntry.find(
            (x: any) => x.id == TyreSell!['tyre']
          )?.tyreId;
          this.TyreSellForm.patchValue({ tyre: tyre });
          this.TyreSellForm.disable();
          this.hasChange = false;
        });
    }
    this.tyreEntry = this.data.tyreEntry;
    this.fetchCustomers();
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.TyreSellForm.valueChanges.subscribe(value => {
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
      this.TyreSellForm.patchValue({ tyre: tyre });
    }
    if (controlName === 'customerName') {
      this.TyreSellForm.patchValue({ customerName: tempValue });
    }
    if (controlName === 'saleCondition') {
      const saleCondition = this.tyreSellConditions.find((x: any) => x.value == tempValue)?.viewValue;
      this.TyreSellForm.patchValue({ saleCondition: saleCondition });
    }
  }

  public filterTyre(event: any) {
    const filterValue =  event.target.value.toLowerCase();
    this.filteredTyreEntry =  this.tyreEntry.filter(option => option.id.toLowerCase().includes(filterValue));
  }

  public filterCustomerName(event: any) {
    const filterValue =  event.target.value.toLowerCase();
    this.filteredCustomerName =  this.customers.filter(option => option.customerName.toLowerCase().includes(filterValue));
  }

  public filterSaleCondition(event: any) {
    const filterValue =  event.target.value.toLowerCase();
    this.filteredSaleCondition =  this.tyreSellConditions.filter(option => option.value.toLowerCase().includes(filterValue));
  }

  formatDates(tyreRetreading: any) {
    tyreRetreading!['saleDate'] = !!tyreRetreading!['saleDate']
      ? tyreRetreading!['saleDate'].toDate()
      : null;
  }

  submitTyreSellForm() {
    this.showLoader = true;
    if (this.action === 'create') {
      this.createTyreSell();
    } else if (this.action === 'edit') {
      this.updateTyreSell();
    }
  }

  createTyreSell() {
    const payload: TyreSell = this.TyreSellForm.value;
    payload.saleCondition = this.tyreSellConditions.find((x: any) => x.viewValue == payload.saleCondition)?.value as string;
    payload.tyre = this.tyreEntry.find((x: any) => x.tyreId == payload.tyre)?.id as string;
    //payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;
    this.tyreSellService
      .createTyreSell(<TyreSell>this.TyreSellForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreSellForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updateTyreSell() {
    this.showLoader = true;
    const payload: TyreSell = this.TyreSellForm.value;
    payload.saleCondition = this.tyreSellConditions.find((x: any) => x.viewValue == payload.saleCondition)?.value as string;
    payload.tyre = this.tyreEntry.find((x: any) => x.tyreId == payload.tyre)?.id as string;
    this.tyreSellService
      .updateTyreSell(this.data.id, <TyreSell>this.TyreSellForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreSellForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetTyreSellForm() {
    this.TyreSellForm.reset();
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
    this.tyreSellService.getCustomersForTyreSell().subscribe(data => {
      this.customers = data as TyreSell[];
    });
  }
}
