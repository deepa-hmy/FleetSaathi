import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Inject,
  ViewChild,
} from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VendorMasterService } from '../vendor-master.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { LocationMasterService } from '../../location-master/location-master.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatInput } from '@angular/material/input';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin, firstValueFrom } from 'rxjs';
// import { MatSelect } from '@angular/material/select';
// import { ReplaySubject, Subject, take, takeUntil } from 'rxjs';

@Component({
  selector: 'app-vendor-master-form',
  templateUrl: './vendor-master-form.component.html',
  styleUrls: ['./vendor-master-form.component.scss'],
})
export class VendorMasterFormComponent {
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  @ViewChild('firstInput') firstInput: ElementRef;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  // @ViewChild('multiSelect', { static: true }) multiSelect: MatSelect;
  // protected _onDestroy = new Subject<void>();
  // public filteredBanksMulti: ReplaySubject<[]> = new ReplaySubject<[]>(1);
  // banks: any = [];
  action: string;
  showLoader = false;
  vendorMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  options: any[] = [];
  AllOptions: any[] = [];
  currentactivityObjData: any
  cityControl: FormControl;
  websitePattern =
    /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-zA-Z0-9]+([.-]?[a-zA-Z0-9]+)*\.[a-zA-Z]{2,5}(:[0-9]{1,5})?(\/.*)?$/;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<VendorMasterFormComponent>,
    public vendorMasterService: VendorMasterService,
    public locationMasterService: LocationMasterService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.locationMasterService.cityStateLists$.subscribe(data => {
      this.options = data;
    });
    this.action = 'create';
    this.hasChange = false;
    //Create form based on LocationMaster interface
    this.vendorMasterForm = this.fb.group({
      vendorName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      vendorService: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      address: [
        null,
        Validators.compose([Validators.maxLength(200)]),
      ],
      state: [null, Validators.compose([Validators.required])],
      city: [
        null,
        Validators.compose([Validators.required, this.validateCity.bind(this)]),
      ],
      pincode: [
        null,
        Validators.compose([
          Validators.pattern(/^\d{6}$/),
        ]),
      ],
      contactPerson: [null, Validators.compose([Validators.maxLength(50)])],
      primaryContactNumber: [
        null,
        Validators.compose([
          Validators.pattern(/^\d{10,}$/),
        ]),
      ],
      alternateContactNumber: [
        null,
        Validators.compose([Validators.pattern(/^\d{10,}$/)]),
      ],
      primaryEmailId: [
        null,
        Validators.compose([Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]),
      ],
      alternateEmailId: [
        null,
        Validators.compose([Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]),
      ],
      website: [
        null,
        Validators.compose([Validators.pattern(this.websitePattern)]),
      ],
      gstNumber: [
        null,
        Validators.compose([Validators.pattern(
          /^(?:[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1})?$/
        )]),
      ],
      // /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
      panNumber: [
        null,
        Validators.compose([Validators.pattern(/^(?:[A-Z]{5}[0-9]{4}[A-Z]{1})?$/)]),
        // /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
      ],
      //   bankMultiCtrl: [[]],
      //   bankMultiFilterCtrl: [''],
    });
    this.cityControl = this.vendorMasterForm.get('city') as FormControl;
    // this.vendorMasterService.vendorServices$.subscribe(data => {
    //   this.banks = data;
    // });
  }

  ngOnInit(): void {
    this.initilizeData()
    // this.filteredBanksMulti.next(this.banks.slice());
    // this.vendorMasterForm.value.bankMultiFilterCtrl.valueChanges
    //   ?.pipe(takeUntil(this._onDestroy))
    //   .subscribe(() => {
    //     this.filterBanksMulti();
    //   });
    if (this.vendorMasterForm) {
      const cityControl = this.vendorMasterForm.get('city');
      if (cityControl) {
        cityControl.valueChanges.subscribe(city => {
          // this.locationMasterService.cityStateLists$.subscribe(data => {
          this.options = this.filterOptions(this.AllOptions, city, 'city');
          // });
        });
      }
      // if (cityControl) {
      //   cityControl.valueChanges.subscribe(city => {
      //     this.onSelectCityChange(city);
      //   });
      // }
    }

  }

  initilizeData() {
    forkJoin({
      options: firstValueFrom(this.locationMasterService.cityStateLists$),
    }).subscribe((res) => {
      console.log("res123", res)


      this.options = res.options
      this.AllOptions = res.options

      if (this.data.action === 'edit') {
        this.action = 'edit';
        setTimeout(() => {
          this.currentactivityObjData = this.vendorMasterForm.value
        }, 500);
        this.handlePatchData()
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.enableCreateButton = false;
        this.vendorMasterForm.disable();
        // this.vendorMasterService
        //   .getVendorMaster(this.data.id)
        //   .then((vm: DocumentData | null) => {
        //     if (!vm) {
        //       this.toasterService.error('Vendor data not found');
        //       return;
        //     }
        //     this.vendorMasterForm.patchValue(vm as any);
        //     this.vendorMasterForm.controls['vendorName'].setValue(vm?.['vendorName'].toUpperCase())
        //     console.log('form value', this.vendorMasterForm.value);
        //     if (this.vendorMasterForm.value.resignDate !== null)
        //       this.vendorMasterForm.disable();
        //     this.hasChange = false;
        //   });
        this.handlePatchData()
      } else {
        this.action = 'create';
      }

    })
  }

  handlePatchData() {
    this.vendorMasterService
      .getVendorMaster(this.data.id)
      .then((vm: DocumentData | null) => {
        if (!vm) {
          this.toasterService.error('Vendor data not found');
          return;
        }
        this.vendorMasterForm.patchValue(vm as any);
        this.vendorMasterForm.controls['vendorName'].setValue(vm?.['vendorName'].toUpperCase())
        this.hasChange = false;
      });
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.vendorMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    // this.setInitialValue();
  }

  // setInitialValue() {
  //   this.filteredBanksMulti
  //     .pipe(take(1), takeUntil(this._onDestroy))
  //     .subscribe(() => {
  //       this.multiSelect.compareWith = (a: any, b: any) => {
  //         console.log('aaaaa', a, 'bbbbb', b);
  //         return a && b && a.id === b.id;
  //       };
  //     });
  // }

  // ngOnDestroy() {
  //   this._onDestroy.next();
  //   this._onDestroy.complete();
  // }

  // filterBanksMulti() {
  //   if (!this.banks) {
  //     return;
  //   }
  //   // get the search keyword
  //   let search = this.vendorMasterForm.value.bankMultiFilterCtrl;
  //   if (!search) {
  //     this.filteredBanksMulti.next(this.banks.slice());
  //     return;
  //   } else {
  //     search = search.toLowerCase();
  //   }
  //   // filter the banks
  //   this.filteredBanksMulti.next(
  //     this.banks.filter(
  //       (bank: any) => bank.name.toLowerCase().indexOf(search) > -1
  //     )
  //   );
  // }

  validateCity(control: { value: any }) {
    if (this.options.includes(control.value)) {
      return null;
    }
    const matchingOption = this.options.find(
      option => option['city'] === control.value
    );
    return matchingOption ? null : { invalidCity: true };
  }

  resetForm() {
    this.vendorMasterForm.reset();
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  onSelectCityChange(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async (result: any[]) => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toLowerCase() === x.city.toLowerCase()
            );
            this.vendorMasterForm.patchValue({ state: obj.state });
          }
        },
        (err: any) => {
          console.log('err', err);
        }
      );
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    if (control === 'city')
      return options.filter(option =>
        option['city'].toLowerCase().includes(filterValue)
      );
    else if (control === 'type')
      return options.filter(option =>
        option['value'].toLowerCase().includes(filterValue)
      );
    else return [];
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'city') {
      this.vendorMasterForm.patchValue({ city: tempValue });
      const obj: any = this.options.find(
        (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
      );
      this.vendorMasterForm.patchValue({ state: obj.state });
    } else {
      this.vendorMasterForm.patchValue({ locationType: tempValue });
      // const obj: any = this.options.find(
      //   (x: any) => tempValue.toLowerCase() === x.locationType.toLowerCase()
      // );
    }
  }

  close(status?: string) {
    console.log('status', status, this.hasChange);
    if (this.action != 'view' && this.hasChange === true) {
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

  submitForm() {
    const newactivityObjData = this.vendorMasterForm.value
    console.log('Submit clicked', this.action);
    this.vendorMasterForm.controls['vendorName'].setValue(this.vendorMasterForm
      .controls['vendorName']?.value.toUpperCase().trim())
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  async create() {
    this.vendorMasterService
      .createVendorMaster(<VendorMaster>this.vendorMasterForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  async update(newactivityObjData: any) {
    this.vendorMasterService
      .updateVendorMaster(
        this.data.id,
        <VendorMaster>this.vendorMasterForm.value
      )
      .then(success => {
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
        this.showLoader = false;
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  async validateVendorMaster() {
    const vendorName = this.vendorMasterForm.controls['vendorName']?.value?.toUpperCase()?.trim();
    if (vendorName) {
      let query = [where('vendorName', '==', vendorName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'vendorMaster',
        query,
        'status',
        this.vendorMasterForm.controls['vendorName'],
        VendorMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('vendorName', '==', vendorName)]
        await this.validationService.checkDuplicationOnCreate(
          'vendorMaster',
          'vendorName',
          this.vendorMasterForm.controls['vendorName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('vendorName', '==', vendorName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'vendorMaster',
          'vendorName',
          this.vendorMasterForm.controls['vendorName'],
          queries
        );
      }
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

  onOptionSelectedOption(event: any) {
    const tempValue = event;
    console.log("tempValue", tempValue);
    this.vendorMasterForm.patchValue({ city: tempValue });
    const obj: any = this.options.find(
      (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    );
    this.vendorMasterForm.patchValue({ state: obj.state });
  }


}
