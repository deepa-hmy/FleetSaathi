import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { AddOptionComponent } from '../add-option/add-option.component';
import { EmployeeMasterFormComponent } from 'src/app/modules/employee-master/employee-master-form/employee-master-form.component';
import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { DocumentData } from '@angular/fire/firestore';
import { values } from 'lodash';
import { Subscription } from 'rxjs';
import { AddOptionService } from '../../services/add-option.service';
import { MatAutocompleteTrigger } from '@angular/material/autocomplete';
@Component({
  selector: 'app-add-manage-option',
  templateUrl: './add-manage-option.component.html',
  styleUrls: ['./add-manage-option.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddManageOptionComponent implements OnInit, AfterViewInit {
  // @Input() control : AbstractControl<any> | null = null;
  @Input() control: FormControl | null = null;
  @Input() departmentOptions: any[] = []; // Input for department options
  @Input() iconName: string = ''; // Input for icon name
  @Input() changeControl: string = ''; // Input for icon name
  @Input() addOptionText: string = ''; // Input for "Add New Option" text
  @Input() addOptionButtonText1: string = ''; // Input for first button text
  @Input() addOptionButtonText2: string = ''; // Input for second button text
  @Input() collectionNameOption: string = ''; // Input for collection Name
  @Output() optionSelected = new EventEmitter<string>(); // Output for option selected
  @Output() optionId = new EventEmitter<string>();
  @Output() IssuingAuthority = new EventEmitter<string>();
  @Output() blur = new EventEmitter<string>();
  @Output() optionValue = new EventEmitter<string>();
  @Output() inputValue = new EventEmitter<string>();
  @Output() optionCreated = new EventEmitter<any>();
  @Input() vehicleCategoryId: string = ''
  @Input() optionFaultId: string = ''
  @Input() categoryId: string = ''
  @Input() makeId: string = ''
  @Input() partId: string = ''
  @Input() tyreBrandId: string = ''
  @Input() type: string = '';
  @Input() canDelete: boolean;
  @Input() focusElement: string = '';
  @Input() action: string = ''
  displayValue: string = '';
  // Dummy control to handle null case
  dummyControl = new FormControl(' ', Validators.required);
  // private controlSubscription: Subscription;
  @ViewChild('mySelect') mySelect: ElementRef<HTMLSelectElement> | undefined;
  @ViewChild('inputRef') inputRef: ElementRef;
  @ViewChild(MatAutocompleteTrigger) autoTrigger!: MatAutocompleteTrigger;
  isOptionClicked: boolean = false;
  constructor(public dialogRef: MatDialogRef<EmployeeMasterFormComponent>, public dialog: MatDialog, public addOptionService: AddOptionService, private cdr: ChangeDetectorRef) {

  }

  selectInputValue(input: HTMLInputElement): void {
    if (input) {
      input.select();
    }
  }


  onBlur(event: any): void {
    const inputValue = event?.target?.value;
    console.log('Blurred input value:', inputValue);

    const selectedOption = this.departmentOptions!.find(item => item.value === inputValue);

    // if (selectedOption) {
    console.log("selectedValue Blurred input value:", selectedOption?.id);
    this.blur.emit(selectedOption?.id ?? null);
    // }
    // this.blur.emit(inputValue); // if you want to emit to parent
  }

  // onBlur(event: any): void {
  //   if (this.isOptionClicked) {
  //     this.isOptionClicked = false;
  //     return;
  //   }

  // }


  onInputChange(event: any) {
    const value = event.target.value;
    console.log("User typing:", value);
    this.inputValue.emit(value);
  }


  // ngOnChanges(changes: SimpleChanges) {


  //   if (this.departmentOptions && changes['departmentOptions']) {
  //     this.departmentOptions = [...changes['departmentOptions'].currentValue];
  //     this.cdr.detectChanges(); // Trigger change detection
  //   }

  //   if (changes['control']) {
  //     this.control = changes['control'].currentValue ?? new FormControl('');
  //     // this.subscribeToControlChanges();
  //   }


  //   if (changes['vehicleCategoryId']) {

  //   }
  // }



  // ngOnChanges(changes: SimpleChanges) {

  //   // when options load
  //   if (changes['departmentOptions']) {
  //     this.departmentOptions = [
  //       ...(changes['departmentOptions'].currentValue || [])
  //     ];

  //     const currentValue = this.control?.value;
  //     if (currentValue) {
  //       this.control?.setValue(currentValue, { emitEvent: false });
  //     }

  //     this.cdr.detectChanges();
  //   }

  //   if (changes['control']) {
  //     this.control = changes['control'].currentValue;
  //   }
  // }

  //=
  ngOnChanges(changes: SimpleChanges) {
    if (
      changes &&
      changes['departmentOptions'] && changes['vehicleCategoryId'] && changes['optionFaultId'] &&
      changes['departmentOptions'].currentValue && changes['control'] && changes['control'].currentValue && changes['canDelete'].currentValue && changes['makeId'].currentValue && changes['focusElement'].currentValue
    ) {
      if (changes['departmentOptions']?.currentValue && Array.isArray(changes['departmentOptions']?.currentValue)) {
        this.departmentOptions = changes['departmentOptions'].currentValue;
      }

      this.control = changes['control'].currentValue;

    }
    if (changes && changes['control'] && changes['control'].currentValue) {
      this.control = changes['control'].currentValue;
    }
    this.cdr.detectChanges()
    if (this?.departmentOptions) {
      // console.log("departmentOptions", this.departmentOptions);
    }

    // if (changes['departmentOptions'] && this.departmentOptions) {
    //   console.log("ngOnchanges call", this.control?.value);
    //   this.setInitialValue(this.control?.value); // Update display value based on current control value
    // }

  }
  //=

  ngOnInit() {
    this.control?.valueChanges.subscribe(value => {
      console.log(' CONTROL VALUE CHANGED:', value);
      //   console.log("contrl valueChanges", value);
      //   if (value) {
      //     this.setInitialValue(value)
      //   }
      // console.log("department Options",this.departmentOptions);
      if (this?.departmentOptions && Array.isArray(this?.departmentOptions) && this.departmentOptions?.length > 0) {
        let filterValue = this.departmentOptions!.filter((data) => data.id == value)
        let optionValueData = filterValue[0]?.value;
        if (optionValueData == 'Electric' || optionValueData == "Trip Complete") {
          // console.log("optionValueData",optionValueData);
          this.optionValue.emit(optionValueData)
        }
        else {
          this.optionValue.emit(undefined)
        }
      }
    }


    )
  }

  // setInitialValue(id: string): void {
  //   const selectedOption = this.departmentOptions!.find(item => item.id === id);
  //   if (selectedOption) {
  //     this.displayValue = selectedOption.value || selectedOption.categoryName; // Set display name
  //   }
  // }

  // setInitialValue(id: string): void {
  //   // Check if departmentOptions is defined and has elements
  //   if (this.departmentOptions && this.departmentOptions.length > 0 && id) {
  //     const selectedOption = this.departmentOptions.find(item => item.id === id);
  //     console.log("selectedOption", selectedOption);


  //     if (selectedOption) {
  //       this.displayValue = selectedOption.value || selectedOption.categoryName; // Set display name
  //       this.cdr.detectChanges()

  //     } else {
  //       console.warn(`No option found for ID: ${id}`);
  //     }
  //   } else {
  //     console.warn('departmentOptions is not initialized or empty.');
  //   }
  // }
  openDropdown() {
    if (this.isOptionClicked) return; 

    setTimeout(() => {
      if (this.departmentOptions?.length > 0 && !this.autoTrigger.panelOpen) {
        this.autoTrigger.openPanel();
      }
    });
  }




  ngAfterViewInit() {
    console.log("focus", this.focusElement);
    if (this.focusElement === 'focus' && this.action === 'create') {
      setTimeout(() => {
        this.inputRef?.nativeElement?.focus({ preventScroll: true });
      }, 200);
    }
    // this.control?.valueChanges.subscribe(value => {
    //   console.log("contrl valueChanges", value);
    //   if (value) {
    //     this.setInitialValue(value)
    //   }
    // })
  }


  // working Code of withour search filter
  // onOptionSelectedOption(event: any) {
  //   const target = event.target as HTMLSelectElement;
  //   console.log("target",target);    
  //   const selectedValue = target.value;

  //   // console.log("selectedValue",selectedValue);
  //   // const selectedOption = target.options[target.selectedIndex];

  //   this.optionSelected.emit(selectedValue);
  //   this.IssuingAuthority.emit(selectedValue);
  //   this.optionId.emit(selectedValue)
  //   // const getOptionId : any = selectedOption?.getAttribute('data-id');
  //   // this.optionId.emit(getOptionId)    
  // }


  // onOptionSelectedOption(event: any) {
  //   this.isOptionClicked = true;

  //   const selectedOption = event.option.value;
  //   if (!selectedOption?.id) return;

  //   console.log('🔽 OPTION CLICKED');
  //   console.log('→ Selected Option:', selectedOption);
  //   console.log('→ Selected ID:', selectedOption.id);
  //   this.control?.setValue(selectedOption.value ?? selectedOption.model ?? '');
  //   this.control?.markAsDirty();
  //   this.control?.markAsTouched();
  //   this.control?.updateValueAndValidity();
  //   this.optionSelected.emit(selectedOption.id);
  //   this.optionId.emit(selectedOption.id);
  //   this.IssuingAuthority.emit(selectedOption.id);
  //   setTimeout(() => {
  //     this.isOptionClicked = false;
  //   });
  //   console.log('✅ Control value (ID):', this.control?.value);
  // }

//=
onOptionSelectedOption(event: any) {
    const target = event.option as HTMLSelectElement;
    const selectedValue = target.value;
    console.log("selectedValue", selectedValue);
    console.log("this.departmentOptions", this.departmentOptions);
    const selectedOption = this.departmentOptions!.find(item => item.id === selectedValue);


    console.log("selectedOption", selectedOption);
    // const selectedOption = target.options[target.selectedIndex];
    if (selectedOption) {
      const selectedName = selectedOption?.value ?? selectedOption?.categoryName ?? selectedOption?.faultType;
      console.log("selectedName", selectedName);
      this.optionSelected.emit(selectedValue);
      this.IssuingAuthority.emit(selectedValue);
      this.optionId.emit(selectedValue)
      // Update the form control to show the selected name
      this.control!.setValue(selectedName);
      // this.displayValue = selectedName;
    }
    // const getOptionId : any = selectedOption?.getAttribute('data-id');
    // this.optionId.emit(getOptionId)    
  }
//=



  AddNewOption(selectedValue: string) {
    console.log("____{", this.addOptionText.split(' ', 1)[0].toLowerCase());

    let optionTitle = (selectedValue.split(' ', 1)[0]).toLowerCase();
    if (optionTitle == 'manage') {
      this.appOptionForm(optionTitle, this.collectionNameOption, 'showTable', '40vw', '60vh', '40vw', '60vh')
    }
    else {
      this.appOptionForm(optionTitle, this.collectionNameOption, 'showAdd', '40vw', '75vh', '40vw', '75vh')
    }
  }

  appOptionForm(optionTitle: string, collectionName: string, showmodal: string, width: string, height: string, maxWidth: string, maxHeight: string) {
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;    
    dialogConfig.width = width;
    dialogConfig.height = height;
    dialogConfig.maxWidth = maxWidth;
    dialogConfig.maxHeight = maxHeight;
    dialogConfig.enterAnimationDuration = '225ms';
    dialogConfig.exitAnimationDuration = '225ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      title: optionTitle,
      optionManageTitle: this.addOptionText.split(' ', 1)[0].toLowerCase(),
      collection: collectionName,
      showModal: showmodal,
      confirmButtonText: 'Add',
      cancelButtonText: 'Cancel',
      // vehicleCategoryId: this.vehicleCategoryId ? this.vehicleCategoryId : ' ',
    };
    if (this.vehicleCategoryId) {
      dialogConfig.data['vehicleCategoryId'] = this.vehicleCategoryId;
    }
    // if (this.optionFaultId) {
    //   dialogConfig.data['optionFaultId'] = this.optionFaultId;
    // }
    if (this.optionFaultId) {
      console.log('[AddManageOption] optionFaultId BEFORE dialog =', this.optionFaultId);
      dialogConfig.data['optionFaultId'] = this.optionFaultId;
    } else {
      console.log('[AddManageOption] optionFaultId is EMPTY');
    }
    if (this.makeId) {
      dialogConfig.data['makeId'] = this.makeId;
    }

    if (this.type) {
      dialogConfig.data['type'] = this.type;
    }

    if (this.tyreBrandId) {
      dialogConfig.data['tyreBrandId'] = this.tyreBrandId;
    }

    if (this.partId) {
      dialogConfig.data['partId'] = this.partId;
    }

    if (this.categoryId) {
      dialogConfig.data['categoryId'] = this.categoryId;
      dialogConfig.data['status'] = 'Active';
    }

    if (this?.changeControl) {
      dialogConfig.data['changeControl'] = this.changeControl;
    }
    console.log(' [AddManageOption] dialogConfig.data =', dialogConfig.data);
    const dialogRef = this.dialog.open(
      AddOptionComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Dialog result: value=${result?.value} - collectionName=${result?.collectionName} -result.id=${result?.id}`);
      if (result != null || result != undefined) {
        if (result?.id) {
          this.control?.setValue(result?.value);
        }
        else {
          // this.addOptionService.getDataByValue(result?.collectionName, result?.value).subscribe((data) => {
          //   this.control?.setValue(data[0]['value']);   
          // })
          this.control?.setValue(result?.value);
        }
        this.cdr.markForCheck();
        this.control?.updateValueAndValidity();
        // let findValue =  data.find((itme: { value: any; })=> itme.value == result?.value)
        // console.log("findValue",findValue);
      }
    });

    // dialogRef.afterClosed().subscribe(result => {
    //   if (!result?.value) return;
    //   const displayValue = result.value;
    //   this.addOptionService
    //     .getDataByValue(result.collectionName, displayValue)
    //     .subscribe((data: any[]) => {
    //       if (!data || data.length === 0) return;
    //       const newOption = data[0];
    //       const exists = this.departmentOptions.some(
    //         opt => opt.id === newOption.id
    //       );
    //       if (!exists) {
    //         this.departmentOptions = [
    //           ...this.departmentOptions,
    //           newOption
    //         ];
    //       }

    //       //  DO NOT AUTO PATCH
    //       // this.control?.setValue(newOption.value ?? newOption.faultType);
    //       this.optionCreated.emit(newOption);
    //       this.control?.updateValueAndValidity();
    //       this.cdr.markForCheck();
    //     });
    // });
  }

  ngOnDestroy() {
    this.departmentOptions = [];
    this.cdr.detectChanges();
  }
}
