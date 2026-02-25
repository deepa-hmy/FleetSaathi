import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Subject, take, takeUntil } from 'rxjs';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { BackendService } from '../../services/backend.service';
import { ToasterService } from '@app/shared/services/toaster.service';

@Component({
  selector: 'app-vehicle-card',
  templateUrl: './vehicle-card.component.html',
  styleUrls: ['./vehicle-card.component.scss']
})
export class VehicleCardComponent implements AfterViewInit {

  vehicleMake: any;
  vehicleModel: any;
  vehicleType: any
  vehicleCategory: any
  fuelType: any = [];

  constructor(
    private vtmService: VehicleTypeMasterService,
    private backendService: BackendService,
    private cdref: ChangeDetectorRef,
    private toasterService: ToasterService
  ) {

    // this.vtmService.getAllVehicleTypeMaster();

    this.vtmService.vehicleMakes$.subscribe(data => {
      this.vehicleMake = data;
    })

    this.vtmService.vehicleModels$.subscribe(data => {
      this.vehicleModel = data;
    })
    this.vtmService.vehicleTypeMaster$.subscribe(data => {
      this.vehicleType = data;
    })
    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data;
    })
    this.vtmService.fuelTypes$.subscribe((data: any) => {
      this.fuelType = data;
      console.log("fuelType", this.fuelType);

    })

  }

  tempVehicleList: any = [];
  originalVehicleList: any = []
  @ViewChild('filterValue1') filterValue1: ElementRef;
  destroy$: Subject<boolean> = new Subject<boolean>();
  @Input() action: string;
  @Input() type: string;
  @Input() selectedVehicle: any;
  @Input() vehicleList: any = null;
  @Input() moduleType: string;
  @Input() enforceSelection: boolean = false;


  @Output() vehicleSelected = new EventEmitter<any>();
  @Output() vehicleDeselected = new EventEmitter<any>();
  @Output() filterApplied = new EventEmitter<string>();
  @Output() inputFocus = new EventEmitter<string>();
  @Output() inputBlur = new EventEmitter<string>();
  @Output() invalidVehicle = new EventEmitter<void>();


  ngOnChanges(changes: SimpleChanges): void {
    console.log('changes', changes);

    if (changes['selectedVehicle']) {
      this.selectedVehicle = this.selectedVehicle;
      console.log("selectedVehicle", this.selectedVehicle);
      this.cdref.detectChanges();
    }

    if (changes['vehicleList'] && changes['vehicleList'].currentValue) {

      let vehicles = [...(this.vehicleList ?? [])];
      this.tempVehicleList = [...vehicles];
      this.originalVehicleList = [...vehicles];

      console.log('Vehicles received in ngOnChanges:', vehicles.length);

      this.cdref.detectChanges();
    }

    if (changes['type']) {
      this.type = this.type;
      console.log("this.type", this.type);
    }
  }

  ngOnInit() {
    this.backendService
      .getAllVehicleMasterOfLoggedInUser("Active")
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          console.log("Response vehicles:", res);
          console.log("First vehicle full object:", res[0]);
          console.log("All ownership types:",
            [...new Set(res.map((x: any) => x.ownershipType))]
          );

          let vehicles = [...(res ?? [])];

          console.log('Module Type:', this.moduleType);

          if (this.moduleType === 'document' || this.moduleType === 'maintenance') {

            console.log('Applying OWNED filter...');

            vehicles = vehicles.filter((x: any) =>
              (x?.ownershipType ?? '')
                .toString()
                .trim()
                .toUpperCase() === 'OWNED'
            );

            console.log('Vehicles after OWNED filter:', vehicles.length);
          }



          this.originalVehicleList = [...vehicles];
          this.tempVehicleList = [...vehicles];

          //==
          if (this.type === 'Electric') {
            console.log("this.type", this.type)
            console.log("this.type", this.type)
            this.vtmService.getAllVehicleTypeMaster().pipe(take(1)).subscribe((data1: any) => {
              console.log("Vehicle Type Master data:", data1);
              if (Array.isArray(data1) && data1.length > 0) {
                // Filter the vehicles to only include Electric ones
                this.tempVehicleList = vehicles.filter((vehicle: any) => {
                  return data1.some((vtm: any) => {
                    // Ensure getNameById returns a valid value
                    const fuelTypeName = this.getNameById(vtm.fuelTypeId);
                    return (
                      vtm.id === vehicle.vehicleTypeMaster &&
                      fuelTypeName === 'Electric'
                    );
                  });
                });
                // this.originalVehicleList = this.tempVehicleList;
                this.tempVehicleList = [...this.tempVehicleList];
                this.originalVehicleList = [...this.tempVehicleList];
                console.log("Filtered Electric Vehicles:", this.tempVehicleList);
              } else {
                console.warn("Vehicle Type Master data is empty or invalid");
                // this.tempVehicleList = [];

                this.tempVehicleList = [...vehicles];
                this.originalVehicleList = [...vehicles];

              }
              this.cdref.detectChanges();
            });
          } else {
            console.log("this.type else", this.type)
            console.log("this.type else", this.type)

            // DO NOT USE res again — use filtered vehicles
            this.tempVehicleList = [...vehicles];
            this.originalVehicleList = [...vehicles];

            this.cdref.detectChanges();
            console.log("Non-Electric Vehicle List:", this.tempVehicleList, this.vehicleList);
          }

        },
        error: err => {
          console.error("Error fetching vehicles:", err);
        },
      });
  }


  getNameById(data: any) {
    console.log("getNameById", data)
    let vehData = this?.fuelType.find((value: any) => value?.id === data)
    return vehData?.value;
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.filterValue1) {
        this.filterValue1?.nativeElement?.focus({ preventScroll: true })
      }
    }, 200);

  }


  applyFilter(event: KeyboardEvent, filterInput: HTMLInputElement) {
    const filterText = filterInput.value.trim().toLowerCase();
    console.log('🔍 Filter text:', filterText);
    console.log('📋 Original vehicle list:', this.originalVehicleList);
    if (!filterText) {
      this.tempVehicleList = [...this.originalVehicleList];
      console.log('⚪ Empty filter, showing all vehicles.');
      console.log('📋 tempVehicleList (reset):', this.tempVehicleList);
      return;
    }
    this.tempVehicleList = this.originalVehicleList.filter((x: any, index: number) => {
      const matches =
        x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
        x?.make?.trim().toLowerCase().includes(filterText) ||
        x?.model?.trim().toLowerCase().includes(filterText) ||
        x?.yearOfManufacture?.toString().toLowerCase().includes(filterText);


      return matches;
    });
    console.log('✅ Filtered vehicle list:', this.tempVehicleList);
  }


  // applyFilter(event: KeyboardEvent, filterInput: HTMLInputElement) {
  //   const filterText = filterInput.value.trim().toLowerCase();

  //   if (filterText === '' && filterText === null && filterText === undefined) {
  //     this.tempVehicleList = [...this.originalVehicleList];
  //   }

  //   // if () {
  //   this.tempVehicleList = this.originalVehicleList.filter((x: any) => {
  //     return (
  //       x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
  //       x?.make?.trim().toLowerCase().includes(filterText) ||
  //       x?.model?.trim().toLowerCase().includes(filterText) ||
  //       x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
  //     );
  //   });
  //   // } else {
  //   //   // this.tempVehicleList = this.vehicleList ? [...this.vehicleList] : [...this.originalVehicleList]; // Reset to full list if no filter
  //   //   // Reset to full list if no filter
  //   // }

  //   // console.log('this.tempVehicleList', this.tempVehicleList);
  // }


  selectVehicle(vehicle: any) {
    this.vehicleSelected.emit(vehicle);
  }

  deSelectVehicle(vehicle: any, filterValue1: ElementRef<any>) {
    this.vehicleDeselected.emit(vehicle);
    // filterValue1?.nativeElement.value = ''
    this.tempVehicleList = [...this.originalVehicleList];
    // filterInput.value.trim().toLowerCase();
  }

  onInputFocus(value: string) {
    // Handle focus if needed
    if (this.inputFocus) {
      this.inputFocus?.emit(value)
    }
  }

  onInputBlur(value: string) {
    // Handle blur if neededz
    const inputEl = this.filterValue1?.nativeElement;
  const typedValue = inputEl?.value?.trim();

  if (this.enforceSelection && typedValue && !this.selectedVehicle) {

    if (inputEl) {
      inputEl.value = '';
    }

    this.tempVehicleList = [...this.originalVehicleList];

    this.invalidVehicle.emit();
    return;
  }
    // const typedValue = this.filterValue1?.nativeElement?.value?.trim();
    // if (typedValue && !this.selectedVehicle) {
    //   this.invalidVehicle.emit(); 
    // }
    if (this.inputBlur) {
      this.inputBlur?.emit(value)
    }
  }

  getIdByName(id: any, name: string) {
    if (name == "make") {
      let data = this?.vehicleMake?.find((data: any) => data?.id == id)
      return data ? data?.value : null;
    }
    if (name == "model") {
      let data = this?.vehicleModel?.find((data: any) => data?.id == id)
      // console.log("data model", data);
      return data ? data?.value : null;

    }
    else if (name === 'vehicleTypeMaster') {
      // console.log("this.vehicleType",this.vehicleType);

      if (this?.vehicleType) {
        let value = this.vehicleType?.find((data: any) => data?.id === id);
        let category = this.vehicleCategory?.find((data: any) => data.id === value?.categoryId);
        //  let value=this.vtmService.getVehicleTypeById(id)
        // console.log("this.vehicleType123", category);
        return category ? category?.value : null;
      }

    }
  }

  ngOnDestroy(): void {
    this.destroy$.next(true);
  }

}
