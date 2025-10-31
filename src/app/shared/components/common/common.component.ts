import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Inject, Input, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from '../../interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { VehicleUserAssociationService } from 'src/app/modules/vehicle-user-association/vehicle-user-association.service';
import { MatSort } from '@angular/material/sort';
import { FormControl, Validators } from '@angular/forms';
import { CityStateComponent } from '../city-state/city-state.component';
import { Timestamp } from '@angular/fire/firestore';
import { firstValueFrom, timestamp } from 'rxjs';
import { TyreDashboardService } from 'src/app/modules/dashboard/tyre-dashboard/tyre-dashboard.service';
import { StockInwardEntryService } from 'src/app/modules/inventory/inventory.service';
import { log } from 'console';
import { DocumentService } from 'src/app/modules/document/document.service';
import { ToasterService } from '../../services/toaster.service';
import { UploadService } from '../../services/upload.service';

@Component({
  selector: 'app-common',
  templateUrl: './common.component.html',
  styleUrls: ['./common.component.scss']
})
export class CommonComponent {
  vehicleDataSource = new MatTableDataSource;
  locationDataSource = new MatTableDataSource;
  odoMeterDataSource = new MatTableDataSource;
  partsdataSoruce = new MatTableDataSource;
  searchValue: string = "";
  displayedColumns: string[] = ['vehicleName'];
  displayedColumns1: string[] = ['locationName'];
  displayedColumns2: string[] = ['module', 'page', 'date', 'action', 'odometerReading'];
  displayedColumns3: string[] = ['part', 'make', 'model', 'availableQty'];
  columnFilteringEnabled = false;
  columnFilteringEnabled1 = false;
  vehicleData: any = [];
  docSchedules: any = [];
  docRenewals: any = [];
  locationData: any = [];
  originalTyreData: any = [];
  @Input() control: FormControl | null = null;
  @Input() codeControl: FormControl | null = null;
  @Input() stateControl: FormControl | null = null;
  @Input() cityData: any = [];
  @Input() plazaData: any = [];
  @Input() tyreData: any = [];
  @Input() selectedTyre: any;
  @Input() canDelete: boolean;
  @Input() collectionNameOption: String = '';
  @Input() type: String = '';
  @Input() action: String = '';
  @Output() optionSelected = new EventEmitter<string>(); // Output for option selected
  tyreBrands: any = [];
  tyreLocation: any = [];
  tyreModals: any = [];
  tyreSizeData: any = [];
  dummyControl = new FormControl(' ', Validators.required);
  @ViewChild('filterValue1') filterValue1: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  modelData: any;
  makeData: any;
  partData: any;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<CommonComponent>, public cdRef: ChangeDetectorRef,
    private vehicleUserAssociationService: VehicleUserAssociationService, public dialog: MatDialog, private tyreDashboardService: TyreDashboardService,
    private stockInwardEntryService: StockInwardEntryService,
    private documentService: DocumentService,
    private toasterService: ToasterService,
    private uploadService: UploadService,
  ) {
    console.log("data", data);
    this.type = this.data.type;
  }

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatSort) sort1: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  @ViewChild('dataTable1', { read: ElementRef }) table1: ElementRef;
  @Output() tyreSelected = new EventEmitter<any>();
  @Output() tyreDeSelected = new EventEmitter<any>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes && changes['tyreData'] && changes['tyreData'].currentValue) {
      this.tyreData = changes['tyreData'].currentValue;
      this.originalTyreData = [...this.tyreData]
      console.log("this.tyreData", this.tyreData);

      this.cdRef.detectChanges();
    }
    if (changes && changes['selectedTyre'] && changes['selectedTyre'].currentValue) {
      this.selectedTyre = changes['selectedTyre'].currentValue;
      this.selectedTyre = this.selectedTyre;
      this.cdRef.detectChanges();
    }
  }

  async ngOnInit() {
    if (this.type == 'Association-Modal') {
      this.vehicleDataSource.sort = this.sort;
      this.vehicleUserAssociationService.getVehicleByUser(this.data?.userId).subscribe((res) => {
        this.vehicleData = res?.[0];

        this.vehicleData = this.vehicleData?.VehicleID.map((vehicleId: string) => {
          const vehicleName = this.getNameById(vehicleId, 'vehicleName');
          return { id: vehicleId, vehicleName };
        });
        this.vehicleDataSource.data = this.vehicleData;
        console.log("vehicleData", this.vehicleData);
      })

      this.locationDataSource.sort = this.sort1;
      this.vehicleUserAssociationService.getLocVehicleByUser(this.data?.userId).subscribe((res) => {
        this.locationData = res?.[0];
        this.locationData = this.locationData?.locationId?.map((locationId: string) => {
          const locationName = this.getNameById(locationId, 'locationName');
          return { id: locationId, locationName };
        }).sort((a: any, b: any) => a.locationName.localeCompare(b.locationName));

        this.locationDataSource.data = this.locationData;
        console.log("locationData", this.locationData);
      })
    }
    else if (this.type == 'odoMeterHistory') {
      let date = this.data?.date;
      console.log("date---", date);

      let filterOdoDataTill = this.data?.odometerData?.filter((item: any) => {
        let odoDate = item?.date instanceof Timestamp
          ? new Date(item?.date.toDate().setHours(0, 0, 0, 0))
          : new Date(item.date).setHours(0, 0, 0, 0);
        return odoDate <= date;
      });


      this.odoMeterDataSource = filterOdoDataTill;

      this.odoMeterDataSource.sort = this.sort;
    }
    else if (this.type == 'tyre-card') {
      this.tyreBrands = await firstValueFrom(this.tyreDashboardService.getAllTyreBrands());
      this.tyreModals = await firstValueFrom(this.tyreDashboardService.getAllTyreModals());
      this.tyreSizeData = await firstValueFrom(this.tyreDashboardService.getAllTyreSize());
      this.tyreLocation = await firstValueFrom(this.tyreDashboardService.getAllLocation());
      console.log("tyreLocation", this.tyreLocation);

    }
    else if (this.data.type == 'available-quantity') {
      this.partData = await firstValueFrom(this.stockInwardEntryService.getAllParts());
      this.makeData = await firstValueFrom(this.stockInwardEntryService.getAllMakes());
      this.modelData = await firstValueFrom(this.stockInwardEntryService.getAllModels());
      console.log("partData", this.partData);
      console.log("makeData", this.makeData);
      console.log("modelData", this.modelData);
      console.log("dataSource");
      this.partsdataSoruce.data = this.data.parts;
    }
    else if (this.data.type == 'vehicle-documents') {
      let docSchedules = await firstValueFrom(this.documentService.getDocumentSchedules());
      let docRenewals = await firstValueFrom(this.documentService.getAllDocumentRenewals());
      let docMaster = await firstValueFrom(this.documentService.getAllDocumentMaster());
      this.docSchedules = docSchedules.filter((x: any) => x.vehicleId == this.data?.vehicle?.id);
      this.docRenewals = docRenewals.filter((x: any) => x.vehicleId == this.data?.vehicle?.id);
      
      this.docSchedules = this.docSchedules.map((schedule: any) => {

        let renewal = this.docRenewals.filter(
          (r: any) => r.vehicleId === schedule.vehicleId && r.docMasterId === schedule.docMasterId
        ).sort((a:any,b:any)=>b.receiptDate - a.receiptDate)

        console.log("filter to get renewal",renewal);

        renewal = renewal?.[0] ?? null;

        let documentPdf;
        let nextRenewDate;

        if(renewal){
          documentPdf = renewal?.documentName?.length > 0 ? renewal?.documentName : [];
        }else{
          documentPdf = schedule?.documentName ?? [];
        }
        
        nextRenewDate = schedule?.nextRenewal instanceof Timestamp ? schedule?.nextRenewal?.toDate() : schedule?.nextRenewal;

        const docMasterName = docMaster.find(
          (r: any) => r.id === schedule.docMasterId
        )?.['title'] ?? '';
        
        if (docMasterName?.toLowerCase()?.trim() == 'insurance' && (renewal?.documentName?.length > 0 || schedule?.documentName?.length > 0)) {
          if (this.data?.vehicle?.insuranceFile?.length > 0) {
            documentPdf = this.data?.vehicle?.insuranceFile;
          }
        }
        return {
          ...schedule,
          documentName: documentPdf,  // overwrite with Renewal's name
          docName: docMasterName,
          nextRenewal: nextRenewDate,
        };
      });

      if (this.data?.vehicle?.rcBook?.length > 0) {
        let data = {
          docName: 'Rc Book',
          nextRenewal: this.data?.vehicle?.registrationEndDate instanceof Timestamp ? this.data?.vehicle?.registrationEndDate.toDate() : new Date(this.data?.vehicle?.registrationEndDate),
          documentName: this.data?.vehicle?.rcFile ?? []
        }
        this.docSchedules.push(data)
      }
      if (this.data?.vehicle?.hypothicationFile?.length > 0) {
        this.data?.vehicle?.hypothicationFile.forEach((data: any) => {
          let item = {
            docName: 'Hypothication File',
            nextRenewal: this.data?.vehicle?.financeEndDate instanceof Timestamp ? this.data?.vehicle?.financeEndDate.toDate() : new Date(this.data?.vehicle?.financeEndDate),
            documentName: [data]
          }
          this.docSchedules.push(item)
        })
      }
      console.log("docSchedules", this.docSchedules);
      console.log("docRenewals", this.docRenewals);
    }
  }

  ngAfterViewInit() {
    if (this.data.action === 'create' && this.type === 'tyre-card') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  drop2(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns2,
      event.previousIndex,
      event.currentIndex
    );
  }

  drop1(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns1,
      event.previousIndex,
      event.currentIndex
    );
  }

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'vehicleName',
      header: 'Vehicle Name',
      // cell: (element: any) => this.getNameById(element, 'vehicleName'), // Pass `element` and `columnDef` dynamically
      cell: (element: any) => `${element?.vehicleName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnConfigLocation: ColumnConfig[] = [
    {
      columnDef: 'locationName',
      header: 'Location Name',
      cell: (element: any) => `${element.locationName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];


  columnConfigOdometer: ColumnConfig[] = [
    {
      columnDef: 'module',
      header: 'Module',
      cell: (element: any) => `${element?.module}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'page',
      header: 'Page Name',
      cell: (element: any) => `${element?.page}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'date',
      header: 'date',
      cell: (element: any) => `${element?.date instanceof Timestamp ? element?.date?.toDate() : element?.date}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'action',
      header: 'User Action',
      cell: (element: any) => `${element?.action}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'odometerReading',
      header: 'odometerReading',
      cell: (element: any) => `${element?.odometerReading}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];


  columnConfigParts: ColumnConfig[] = [
    {
      columnDef: 'part',
      header: 'part',
      cell: (element: any) => `${this.getNameById(element?.part, 'part')}`,
      sortable: true,
      filterable: true,
      width: '90px',
    },
    {
      columnDef: 'make',
      header: 'Make Name',
      cell: (element: any) => `${this.getNameById(element?.make, 'make')}`,
      sortable: true,
      filterable: true,
      width: '90px',
    },
    {
      columnDef: 'model',
      header: 'Model Name',
      cell: (element: any) => `${this.getNameById(element?.model, 'model')}`,
      sortable: true,
      filterable: true,
      width: '90px',
    },
    {
      columnDef: 'availableQty',
      header: 'AvailableQty',
      cell: (element: any) => `${element?.availableQty}`,
      sortable: true,
      filterable: true,
      width: '80px',
    },
  ];


  close() {
    this.dialogRef.close();
  }


  getNameById(data: any, def: string) {
    if (def === 'vehicleName') {
      const filteredData = this.data.vehicleMasterData?.find((item: any) => item.id === data);
      return filteredData?.numberPlate || ' ';
    }
    if (def === 'locationName') {
      const filteredData = this.data.locationMasterData?.find((item: any) => item.id === data);
      return filteredData?.locationName || ' ';
    }
    if (def === 'part') {
      const filteredData = this.partData?.find((item: any) => item.id === data);
      return filteredData?.partName || ' ';
    }
    if (def === 'make') {
      const filteredData = this.makeData?.find((item: any) => item.id === data);
      return filteredData?.value || ' ';
    }
    if (def === 'model') {
      const filteredData = this.modelData?.find((item: any) => item.id === data);
      return filteredData?.value || ' ';
    }
  }

  applySearch() {
    console.log("this.searchValue", this.searchValue);
    let searchValue = this.searchValue?.trim()?.toLowerCase();
    if (!searchValue) {
      this.vehicleDataSource.data = this.vehicleData;
      this.locationDataSource.data = this.locationData;
    } else {
      this.vehicleDataSource.data = this.vehicleData.filter((vehicle: any) =>
        vehicle?.vehicleName?.toLowerCase()?.includes(searchValue)
      );

      this.locationDataSource.data = this.locationData.filter((location: any) =>
        location?.locationName?.toLowerCase()?.includes(searchValue)
      );
    }
  }



  onOptionSelectedOption(event: any) {
    const selectedValue = event.option.value;
    console.log("selectedValue", selectedValue);
    const selectedOption = this.cityData!.find((item: any) => item.id === selectedValue);
    console.log("selectedOption", selectedOption);
    this.optionSelected.emit(selectedValue);

  }

  AddNewCity(selectedValue: string,modalType: string) {

    if (selectedValue == 'add') {
      this.appOptionForm('40vw', '40vh', '40vw', '40vh', 'add',modalType)
    }
    else {
      this.appOptionForm('40vw', '60vh', '40vw', '60vh', 'showTable',modalType)
    }
  }


  appOptionForm(width: string, height: string, maxWidth: string, maxHeight: string, type: string,modalType: string) {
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
      action: type,
      type: modalType,
    };

    const dialogRef = this.dialog.open(
      CityStateComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log('Dialog result: value', result);
      if (result) {
        this.control?.setValue(result?.city ?? result?.tollplazaName);
        this.codeControl?.setValue(result?.tollplazacode);
        this.stateControl?.setValue(result?.state);
      }
    });
  }








  applyFilter(event: any) {
    const filterText = (event.target.value)?.toLowerCase();
    console.log("filterText", filterText)

    if (filterText !== '') {
      this.tyreData = this.originalTyreData.filter((x: any) => {
        return (
          x?.tyreId?.trim().toLowerCase().includes(filterText) ||
          x?.brand?.trim().toLowerCase().includes(filterText) ||
          x?.tyreSize?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.totalRunning == filterText ||
          x?.location?.trim().toLowerCase().includes(filterText)
        );
      });
    } else {
      this.tyreData = [...this.originalTyreData];
    }
  }


  tyreSelect(tyre: any) {
    this.tyreSelected.emit(tyre);
    this.selectedTyre = tyre;
  }

  deSelectTyre(tyre: any) {
    this.selectedTyre = null;
    this.tyreDeSelected.emit(tyre);
  }

  truncateTitle(title: string, maxLength: number = 15) {
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }

  viewPdf(item: any) {
    console.log("item", item)
    if (item?.documentName?.length > 0) {
      item?.documentName.forEach((element: any) => {
        this.uploadService
          .getFileUpload(element)
          .then((e: any) => {
            console.log('eeeeeeee', e);
            window.open(e?.url, '_blank');
          })
          .catch(error => {
            console.log('error', error);
          });
      });

    }
    else {
      this.toasterService.showToaster('PDF is not Available');
    }
  }

  getBgColor(renewalDate: any) {
    let currentDate = new Date();
    const next30Days = new Date();
    next30Days.setDate(currentDate.getDate() + 30);
    renewalDate.setHours(0, 0, 0, 0);
    currentDate.setHours(0, 0, 0, 0);
    next30Days.setHours(0, 0, 0, 0);

    if (renewalDate <= next30Days && renewalDate > currentDate) {
      return 'text-soft-warning';
    } else if (renewalDate < currentDate) {
      return 'text-soft-danger';
    } else {
      return 'text-soft-success';
    }
  }

}







