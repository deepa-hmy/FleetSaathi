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
import { TyreScrapService } from '../tyre-scrap.service';
import { TyreScrap } from 'src/app/shared/interfaces/tyre/tyre-scrap';
import { TyreRetreadingService } from '../../tyre-retreading/tyre-retreading.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-tyre-scrap-form',
  templateUrl: './tyre-scrap-form.component.html',
  styleUrls: ['./tyre-scrap-form.component.scss'],
})
export class TyreScrapFormComponent {

  @ViewChild('firstInput') firstInput: ElementRef;

  action: string;
  showLoader = false;
  tyreScrapForm: FormGroup;
  editor: Editor;
  html: '';
  currentactivityObjData: any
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
  filteredScrapReason: any[];
  scrapReasons: string[];

  @ViewChild('autoInput1') autoInput1: ElementRef;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreScrapFormComponent>,
    public dialog: MatDialog,
    public tyreRetreadingService: TyreRetreadingService,
    public tyreScrapService: TyreScrapService,
    private validationService: ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.tyreScrapForm = this.fb.group({
      scrapDate: [new Date(), Validators.compose([Validators.required])],
      tyre: [null, Validators.compose([Validators.required])],
      scrapReason: [null, [Validators.required, Validators.min(0)]],
      notes: [null]
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();
    if (this.data.action === 'edit') {
      setTimeout(() => {
        this.currentactivityObjData = this.tyreScrapForm.value
      }, 500);
      this.action = 'edit';
      this.tyreScrapService
        .getTyreScrap(this.data.id)
        .then((TyreScrap: DocumentData | null) => {
          if (!TyreScrap) {
            this.toasterService.error('Tyre Retreading Entry not found');
          }
          this.formatDates(TyreScrap);
          this.tyreScrapForm.patchValue(TyreScrap as any);
          const tyre = this.tyreEntry.find(
            (x: any) => x.id == TyreScrap!['tyre']
          )?.tyreId;
          this.tyreScrapForm.patchValue({ tyre: tyre });
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.tyreScrapService
        .getTyreScrap(this.data.id)
        .then((TyreScrap: DocumentData | null) => {
          if (!TyreScrap) {
            this.toasterService.error('Tyre Retreading Entry not found');
          }
          this.tyreScrapForm.patchValue(TyreScrap as any);
          const tyre = this.tyreEntry.find(
            (x: any) => x.id == TyreScrap!['tyre']
          )?.tyreId;
          this.tyreScrapForm.patchValue({ tyre: tyre });
          this.tyreScrapForm.disable();
          this.hasChange = false;
        });
    }
    // this.tyreEntry = this.data.tyreEntry;
    // this.filteredTyreEntry = this.data.tyreEntry;
    this.getTyreEntries()
    this.fetchScrapReason();
  }


  getTyreEntries() {
    this.tyreRetreadingService.getFilteredTyres().subscribe(data => {
      console.log("tyres", data);
      const tyres: TyreEntry[] = data.map((doc: any) => doc as TyreEntry);

     this.tyreEntry = tyres.filter(
      tyre =>
        tyre.status?.toLowerCase() === 'unmount' ||
        tyre.status?.toLowerCase() === 'inactive'     
    );

      // this.tyreEntry = data as TyreEntry[];
      // this.filteredTyreEntry = data as TyreEntry[];
      this.filteredTyreEntry = this.tyreEntry;
      console.log("Filtered tyres for scrap sale:", this.filteredTyreEntry);
      // console.log("Tyre statuses:", tyres.map(t => t.status));
    });
  }
  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.tyreScrapForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  // formatDates(tyreRetreading: any) {
  //   tyreRetreading!['scrapDate'] = !!tyreRetreading!['scrapDate']
  //     ? tyreRetreading!['scrapDate'].toDate()
  //     : null;
  // }

  formatDates(tyreRetreading: any) {
    tyreRetreading!['scrapDate'] = tyreRetreading!['scrapDate'] && tyreRetreading!['scrapDate'] instanceof Timestamp
      ? tyreRetreading!['scrapDate'].toDate()
      : tyreRetreading!['scrapDate'],
      'dd/MM/yyyy',
      'en-US';
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'tyre') {
      const tyre = this.tyreEntry.find((x: any) => x.id == tempValue)?.tyreId;
      this.tyreScrapForm.patchValue({ tyre: tyre });
    }
    if (controlName === 'scrapReason') {
      this.tyreScrapForm.patchValue({ scrapReason: tempValue });
    }
  }

  public filterTyre(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredTyreEntry = this.tyreEntry.filter(option =>
      option.id.toLowerCase().includes(filterValue)
    );
  }

  public filterScrapReason(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredScrapReason = this.scrapReasons.filter(option => option.toLowerCase().includes(filterValue));
  }

  submittyreScrapForm() {
    let newactivityObjData = JSON.parse(JSON.stringify(this.tyreScrapForm.value));
    // newactivityObjData = this.formatDates(newactivityObjData)

    // this.showLoader = true;


    this.showLoader = true;
    if (this.action === 'create') {
      this.createtyreScrap();
    } else if (this.action === 'edit') {
      this.updatetyreScrap(newactivityObjData);
    }
  }

  createtyreScrap() {
    const payload: TyreScrap = this.tyreScrapForm.value;
    const tyre = this.tyreEntry.find(
      (x: any) => x.tyreId == payload.tyre
    )
    payload.tyre = tyre?.id as string;

    this.tyreScrapService
      .createTyreScrap(<TyreScrap>payload, tyre?.tyreId)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreScrapForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updatetyreScrap(newactivityObjData: any) {
    const payload: TyreScrap = this.tyreScrapForm.value;
    const tyre = this.tyreEntry.find(
      (x: any) => x.tyreId == payload.tyre
    )
    payload.tyre = tyre?.id as string;
    this.showLoader = true;
    this.tyreScrapService
      .updateTyreScrap(
        this.data.id,
        // <TyreScrap>this.tyreScrapForm.value, newactivityObjData, this.currentactivityObjData, tyre?.tyreId
        <TyreScrap>payload, newactivityObjData, this.currentactivityObjData, tyre?.tyreId
      )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreScrapForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resettyreScrapForm() {
    this.tyreScrapForm.reset();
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

  fetchScrapReason() {
    this.tyreScrapService.getTyreScrapReasons().subscribe(data => {
      this.scrapReasons = data as [];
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