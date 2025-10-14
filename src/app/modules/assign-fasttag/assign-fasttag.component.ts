import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { PetroCardService } from '../petro-card/petro-card.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatTableDataSource } from '@angular/material/table';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { PetroCard } from 'src/app/shared/interfaces/petro-card';
import { DocumentData } from '@angular/fire/firestore';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatInput } from '@angular/material/input';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { FasttagCreationService } from '../fasttag-creation/fasttag-creation.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-assign-fasttag',
  templateUrl: './assign-fasttag.component.html',
  styleUrls: ['./assign-fasttag.component.scss']
})
export class AssignFasttagComponent {

  dataSource = new MatTableDataSource<any>();
  displayedColumns: string[] = [];
  columnConfigs: ColumnConfig[] = [];
  filters: { [key: string]: string[] } = {};
  activeFilters: { column: string; values: string[] }[] = [];
  filteredData = [];
  originalData: any[] = [];
  searchValue = '';
  columnFilteringEnabled = false;
  selectedVehicle: any = [];
  selectedFastTagCard: any;
  modelList: any = [];
  makeList: any = [];
  @ViewChild('filterValue1') filterValue1: any;
  @ViewChild('filterValue2') filterValue2: any;
  tempVehicleList: any = [];
  vehicleList: any = [];
  cardList: any = [];
  bankData: any = []
  tempCardList: any = [];
  //set table default columns
  defaultColumns: string[] = [
    'vehicleImg',
    'numberplate',
    'make',
    'model',
    'yearOfManufacture',
    'color',
    'action',
  ];
  vendorData = [];
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  vehicleType: DocumentData[];
  vehicleCategory: DocumentData[];
  constructor(
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private toasterService: ToasterService,
    private petroCardMasterService: PetroCardService,
    private backendService: BackendService,
    private vehicleRegisterService: VehicleRegisterService,
    private vendorMasterService: VendorMasterService,
    private vtmService: VehicleTypeMasterService,
    private fasttagCreationService: FasttagCreationService
  ) {
    this.getIssuingCompany();
    this.getAllVehicleMaster();
    this.getAllFastTag();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.originalData = [];

    this.vtmService.vehicleMakes$.subscribe(data => {
      this.makeList = data
      console.log("makeList", data);

    })

    this.vtmService.vehicleModels$.subscribe(data => {
      this.modelList = data
      console.log("makeList", data);

    })

    this.vtmService.vehicleTypeMaster$.subscribe(data => {
      this.vehicleType = data;
    })

    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data;
    })

    this.dataSource.data = [];
    this.columnConfigs = [
      {
        columnDef: 'vehicleImg',
        header: 'Vehicle No.',
        cell: (element: VehicleMaster) => `${element?.vehicleImg}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'numberplate',
        header: 'Number Plate',
        cell: (element: VehicleMaster) => `${element.numberPlate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'make',
        header: 'Make',
        // cell: (element: VehicleMaster) => `${element.makeId}`,
        cell: (element: VehicleMaster) => {
          const make = this.makeList.find((item: any) => item.id === element.makeListId)
          return make ? make.value : ''
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'model',
        header: 'Model',
        // cell: (element: VehicleMaster) => `${element.modelListId}`,
        cell: (element: VehicleMaster) => {
          const model = this.modelList.find((item: any) => item.id === element.modelListId)
          return model ? model.value : ''
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'yearOfManufacture',
        header: 'Manufacture Year',
        cell: (element: VehicleMaster) => `${element.yearOfManufacture}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'color',
        header: 'Color',
        cell: (element: VehicleMaster) => `${element.color}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    setTimeout(() => {
      this.firstInput.focus({ preventScroll: true });
    }, 200);
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return (
          !this.selectedFastTagCard.assignVehicle.includes(x.id) &&
          (x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
            x?.make?.trim().toLowerCase().includes(filterText) ||
            x?.model?.trim().toLowerCase().includes(filterText) ||
            x?.yearOfManufacture
              ?.toString()
              .toLowerCase()
              .includes(filterText) ||
            x?.color?.trim().toLowerCase().includes(filterText))
        );
      });
    }
    if (flag === 'filterValue2') {
      const filterText = (
        this.filterValue2.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempCardList = this.cardList.filter((x: any) => {
        return (
          x.cardNumber.trim().toLowerCase().includes(filterText) ||
          x.cardName.trim().toLowerCase().includes(filterText) ||
          x.openingBalance.toString().toLowerCase().includes(filterText) ||
          x.totalRechargeAmount.toString().toLowerCase().includes(filterText) ||
          x.totalUsedAmount.toString().toLowerCase().includes(filterText) ||
          this.vendorData.some(
            (y: any) =>
              y.id === x.issuingCompany &&
              y.vendorName.toLowerCase().includes(filterText)
          )
        );
      });
    }
  }

  getNameByIdData(id: string, type: string) {
    if (type === "model") {
      const model = this.modelList.find((item: any) => item.id === id)
      return model ? model.value : ''
    } else if (type === "make") {
      const make = this.makeList.find((item: any) => item.id === id)
      return make ? make.value : ''
    }
    else if (type === 'vehicleTypeMaster') {
      // console.log("this.vehicleType",this.vehicleType);

      if (this?.vehicleType) {
        let value = this.vehicleType?.find((data: any) => data?.id === id);
        let category = this.vehicleCategory?.find((data: any) => data?.id === value!?.['categoryId']);
        //  let value=this.vtmService.getVehicleTypeById(id)
        // console.log("this.vehicleType123", category);
        return category ? category['value'] : null;
      }

    }
    else {
      return ''
    }
  }

  selectVehicle(element: any) {
    console.log('this.selectedFastTagCard', this.selectedFastTagCard);
    this.filterValue1.nativeElement.value = '';
    const updatedFastTagCard = {
      ...this.selectedFastTagCard,
      assignVehicle: this.selectedFastTagCard.assignVehicle
        ? [...this.selectedFastTagCard.assignVehicle, element.id]
        : [element.id],
    };
    this.fasttagCreationService
      .updateFastTagCard(
        this.selectedFastTagCard.id,
        updatedFastTagCard,
        'addVehicle'
      )
      .then(data => {
        this.tempVehicleList = [];
        this.fasttagCreationService
          .getFastTagById(this.selectedFastTagCard.id)
          .then((scm: DocumentData | any) => {
            if (!scm) {
              this.toasterService.error('Petro Card not found');
              return;
            }
            this.selectedFastTagCard = scm;
            const vehicles = this.vehicleList.filter((x: any) => {
              return this.selectedFastTagCard.assignVehicle.includes(x.id);
            });
            this.originalData = vehicles;
            this.dataSource.data = vehicles;
            this.cdRef.detectChanges();
          });
      })
      .catch(error => {
        console.log('error', error);
      });
  }

  selectCard(element: any) {
    this.selectedFastTagCard = element;
    console.log("this.selectedFastTagCard", this.selectedFastTagCard);

    this.tempCardList = [];
    this.filterValue2.nativeElement.value = '';
    this.fasttagCreationService.getFastTagById(this.selectedFastTagCard.id)
      .then((scm: any) => {
        if (!scm) {
          this.toasterService.error('Fast Tag not found');
          return;
        }

        const filterName = this.bankData.find((bank: any) => bank.id === scm?.bankName);
        scm['bank'] = filterName ? filterName['value'] : null;

        this.selectedFastTagCard = scm;
        this.selectedFastTagCard.id = element.id;

        
        console.log("this.selectedFastTagCard", this.selectedFastTagCard);
        console.log("this.vehicleList", this.vehicleList);
        const vehicles = this.vehicleList.filter((x: any) => {
          return this.selectedFastTagCard?.assignVehicle?.includes(x?.id);
        });
        console.log("vehicles", vehicles);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
        });
        this.displayedColumns = this.defaultColumns;
        this.originalData = vehicles;
        this.dataSource.data = vehicles;
        this.dataSource.sort = this.sort;
        console.log('this.dataSource', this.dataSource);
        this.cdRef.detectChanges();
        this.applyFilters();
      });
  }


  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return !this.selectedFastTagCard?.assignVehicle?.includes(x?.id);
      });
      console.log("this.tempVehicleList", this.tempVehicleList)
    }
    if (flag === 'filterValue2') {
      this.tempCardList = this.cardList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      const updatedFastTagCard = {
        ...this.selectedFastTagCard,
        assignVehicle: this.selectedFastTagCard.assignVehicle
          ? [...this.selectedFastTagCard.assignVehicle, ...this.selectedVehicle]
          : [...this.selectedVehicle],
      };
      this.fasttagCreationService
        .updateFastTagCard(
          this.selectedFastTagCard.id,
          updatedFastTagCard,
          'addVehicle'
        )
        .then(data => {
          this.tempVehicleList = [];
          this.fasttagCreationService.getFastTagById(this.selectedFastTagCard.id)
            .then((scm: DocumentData | any) => {
              if (!scm) {
                this.toasterService.error('Fast Tag not found');
                return;
              }
              this.selectedFastTagCard = scm;
              const vehicles = this.vehicleList.filter((x: any) => {
                return this.selectedFastTagCard?.assignVehicle?.includes(x.id);
              });
              this.originalData = vehicles;
              this.dataSource.data = vehicles;
              this.cdRef.detectChanges();
            });
        })
        .catch(error => {
          console.log('error', error);
        });
      this.filterValue1.nativeElement.value = '';
      this.selectedVehicle = [];
    }
    if (flag === 'filterValue2') {
      this.filterValue2.nativeElement.value = '';
    }
  }

  addToList(element: any, event: any) {
    this.selectedVehicle.push(element.id);
  }

  deSelectCard() {
    this.selectedFastTagCard = undefined;
    this.selectedVehicle = [];
    this.dataSource.data = [];
    this.originalData = [];
    this.tempCardList = this.cardList;
    this.tempVehicleList = [];
  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }

      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  deleteRecord(id: string, name: string) {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.filterValue1.nativeElement.value = '';
        const updatedFastTagCard = {
          ...this.selectedFastTagCard,
          assignVehicle: this.selectedFastTagCard.assignVehicle.filter(
            (i: any) => i !== id
          ),
        } as PetroCard;
        console.log('updatedFastTagCard', updatedFastTagCard);
        this.petroCardMasterService
          .updatePetroCard(
            this.selectedFastTagCard.id,
            updatedFastTagCard,
            'deleteVehicle'
          )
          .then(data => {
            this.tempVehicleList = [];
            this.petroCardMasterService
              .getPetroCard(this.selectedFastTagCard.id)
              .then((scm: DocumentData | any) => {
                if (!scm) {
                  this.toasterService.error('Petro Card not found');
                  return;
                }
                this.selectedFastTagCard = scm;
                const vehicles = this.vehicleList.filter((x: any) => {
                  return this.selectedFastTagCard.assignVehicle.includes(x.id);
                });
                this.originalData = vehicles;
                this.dataSource.data = vehicles;
                this.tempVehicleList = this.vehicleList.filter((x: any) => {
                  return !this.selectedFastTagCard.assignVehicle.includes(x.id);
                });
                this.cdRef.detectChanges();
              });
          })
          .catch(error => {
            console.log('error', error);
          });
      }
    });
  }

  getIssuingCompany() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.vendorData = data;
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  getAllVehicleMaster() {
    // this.vehicleRegisterService.getAllVehicleMaster().subscribe((data: any) => {
    this.backendService.getAllVehicleMasterOfLoggedInUser("Active").subscribe((data: any) => {
      console.log('vehicle master data', data);
      this.vehicleList = data;
    });
  }


  async getAllFastTag() {
    this.bankData = await firstValueFrom(this.fasttagCreationService.getAllBanksData());
    this.fasttagCreationService.getAllBankCreationData("Active").subscribe((data: any) => {
      data.forEach((item: any) => {
        const filterName = this.bankData.find((bank: any) => bank.id === item.bankName);
        item['bank'] = filterName ? filterName['value'] : null;
      })
      console.log('fast Tag card data', data);
      this.cardList = data;
      this.tempCardList = this.cardList;
    });
  }

  filterOptions(options: any[], value: string): any[] {
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    return options.filter(option =>
      option['vendorName'].toLowerCase().includes(filterValue)
    );
  }

  getVendorName(item: any) {
    const match: any = this.vendorData.find(
      (vendor: any) => vendor.id === item
    );
    return match ? match.vendorName : null;
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
    }
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }
    this.applyFilters();
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    this.activeFilters = activeFilters;

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;
        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value: any) => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
        })
      );
      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }
}
