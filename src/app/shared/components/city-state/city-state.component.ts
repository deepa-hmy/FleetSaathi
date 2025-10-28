import { Component, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { where } from '@firebase/firestore';
import { ToasterService } from '../../services/toaster.service';
import { CityStateService } from '../../services/city-state.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatSort } from '@angular/material/sort';
import { ColumnConfig } from '../../interfaces/column-config';
import { MatTableDataSource } from '@angular/material/table';
import { FasttagTransactionService } from 'src/app/modules/fasttag-transaction/fasttag-transaction.service';
import { ValidationService } from '../../services/validation.service';

@Component({
  selector: 'app-city-state',
  templateUrl: './city-state.component.html',
  styleUrls: ['./city-state.component.scss']
})
export class CityStateComponent {
  type: string = '';
  cityStateForm: FormGroup
  tollForm: FormGroup
  stateData: any = []
  originalData: any = []
  cityStateList: any = []
  displayedColumns: string[] = ['city', 'state', 'action'];
  displayedColumnsToll: string[] = ['tollplazaName', 'tollplazacode', 'action'];
  @ViewChild(MatSort) sort: MatSort
  dataSource = new MatTableDataSource;
  paginator: any;
  columnFilteringEnabled = false;
  cityLastData: any;


  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<CityStateComponent>, public dialog: MatDialog, private fb: FormBuilder, private toasterService: ToasterService, private cityStateService: CityStateService, private fasttagTransactionService: FasttagTransactionService,
    private validationService: ValidationService
  ) {
    this.cityStateService.getAllCityStateList();
    this.cityStateService.getAllState();

    console.log("data", data);
    this.type = this.data.type;


    this.cityStateForm = this.fb.group({
      city: ["", [Validators.required]],
      state: ["", [Validators.required]],
    });

    this.tollForm = this.fb.group({
      tollplazaName: ["", [Validators.required]],
      tollplazacode: ["", [Validators.required]],
    });
  }

  async ngOnInit() {
    if (this.data.type == 'city-state') {
      await this.cityStateService.stateList$.subscribe((data => {
        this.stateData = data;
      }))

      if (this.data.action == 'showTable') {
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;

        await this.cityStateService.cityState$.subscribe((data) => {
          this.cityStateList = data;
          this.originalData = this.cityStateList;
          this.dataSource.data = this.cityStateList;
        });
      }

      if (this.data.action == 'edit') {
        this.cityStateForm.patchValue(this.data?.data)
      }


      const stateControl = this.cityStateForm.get('state');
      if (stateControl) {
        stateControl.valueChanges.subscribe(state => {
          this.cityStateService.stateList$.subscribe(data => {
            this.stateData = this.filterOptions(data, state, 'state');
          });
        });
      }

    }
    else if (this.data.type == 'toll-plaza') {
      if (this.data.action == 'showTable') {
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;

        await this.fasttagTransactionService.plazaData$.subscribe((data) => {
          this.originalData = data;
          this.dataSource.data = data;
        });
      }

      if (this.data.action == 'edit') {
        this.tollForm.patchValue(this.data?.data)
      }
    }
  }


  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    console.log("filterValue", filterValue);
    return options?.filter(option =>
      option['value']?.toLowerCase()?.includes(filterValue)
    );
  }


  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'city',
      header: 'City',
      cell: (element: any) => `${element?.city}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state',
      header: 'State',
      cell: (element: any) => `${element?.state}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnConfigsToll: ColumnConfig[] = [
    {
      columnDef: 'tollplazaName',
      header: 'Toll Plaza Name',
      cell: (element: any) => `${element?.tollplazaName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tollplazacode',
      header: 'Toll Plaza Code',
      cell: (element: any) => `${element?.tollplazacode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  async addDataToCollection() {
    if (this.data.action == 'add') {
      this.create()
    }
    if (this.data.action == 'edit') {
      this.update()
    }
  }


  async create() {
    this.cityStateForm.controls['city'].setValue(this.cityStateForm.value.city?.toUpperCase())
    this.cityStateForm.controls['state'].setValue(this.cityStateForm.value.state?.toUpperCase())
    let data = await this.cityStateService.createNewCity(this.cityStateForm.value)
    console.log("data", data)
    this.close(this.cityStateForm.value);
    this.cityStateForm.reset()
  }

  async update() {
    this.cityStateForm.controls['city'].setValue(this.cityStateForm.value.city?.toUpperCase())
    this.cityStateForm.controls['state'].setValue(this.cityStateForm.value.state?.toUpperCase())
    this.cityStateService.updateCity(this.cityStateForm.value, this.data?.id).then(() => {
      this.close();
      this.cityStateForm.reset()
    })
  }


  async addDataToCollectionToll() {
    if (this.data.action == 'add') {
      this.createToll()
    }
    if (this.data.action == 'edit') {
      this.updateToll()
    }
  }


  async createToll() {
    this.tollForm.controls['tollplazaName'].setValue(this.tollForm.value.tollplazaName?.toUpperCase())
    this.tollForm.controls['tollplazacode'].setValue(this.tollForm.value.tollplazacode?.toUpperCase())
    let data = await this.fasttagTransactionService.createPlazaMaster(this.tollForm.value)
    console.log("data", data)
    this.close(this.tollForm.value);
    this.tollForm.reset()
  }

  async updateToll() {
    this.tollForm.controls['tollplazaName'].setValue(this.tollForm.value.tollplazaName?.toUpperCase())
    this.tollForm.controls['tollplazacode'].setValue(this.tollForm.value.tollplazacode?.toUpperCase())
    this.fasttagTransactionService.updatePlazaMaster(this.tollForm.value, this.data?.id).then(() => {
      this.close();
      this.tollForm.reset()
    })
  }

  openAddFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    type: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.height = '40vh';
    dialogConfig.maxWidth = '40vw';
    dialogConfig.maxHeight = '40vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'add',
      type: type
    };

    const dialogRef = this.dialog.open(
      CityStateComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log("result", result)
      this.cityLastData = result;
    });
  }

  deleteRecord(id: any) {
    this.cityStateService.deleteCity(id).then((success: any) => {
      if (success) {
        this.dialogRef.close();
      }
    })
      .catch((err) => {
        console.log("err", err);

      });
  }


  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    element: any,
    type: string
  ): void {
    console.log("element", element);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.height = '45vh';
    dialogConfig.maxWidth = '40vw';
    dialogConfig.maxHeight = '45vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: element.id,
      data: element,
      type: type
    };

    const dialogRef = this.dialog.open(
      CityStateComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log("result", result)
    });
  }

  close(data: any = null) {
    if (data) {
      this.dialogRef.close(data);
    } else {
      this.dialogRef.close(this.cityLastData);
    }
  }

  checkInvalidCategory(value: any, data: any) {
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        this.cityStateForm.controls['state'].setErrors({ invalidState: true });
        return true;
      } else {
        this.cityStateForm.controls['state'].setErrors(null);
        return false;
      }
    } else {
      return false;
    }
  }

}
