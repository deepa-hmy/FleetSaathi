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

@Component({
  selector: 'app-city-state',
  templateUrl: './city-state.component.html',
  styleUrls: ['./city-state.component.scss']
})
export class CityStateComponent {
  type: string = '';
  cityStateForm: FormGroup
  stateData: any = []
  originalData: any = []
  cityStateList: any = []
  displayedColumns: string[] = ['city', 'state', 'action'];
  @ViewChild(MatSort) sort: MatSort
  dataSource = new MatTableDataSource;
  paginator: any;
  columnFilteringEnabled = false;
  cityLastData : any;


  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<CityStateComponent>, public dialog: MatDialog, private fb: FormBuilder, private toasterService: ToasterService, private cityStateService: CityStateService
  ) {
    this.cityStateService.getAllCityStateList();
    this.cityStateService.getAllState();

    console.log("data", data);
    this.type = this.data.type;


    this.cityStateForm = this.fb.group({
      city: ["", [Validators.required]],
      state: ["", [Validators.required]],
    });
  }

  async ngOnInit() {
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


  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    console.log("filterValue",filterValue);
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

  openAddFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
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
    element: any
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
      data: element
    };

    const dialogRef = this.dialog.open(
      CityStateComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log("result", result)
    });
  }

  close(data:any=null) {
    if(data){
      this.dialogRef.close(data);
    }else{
      this.dialogRef.close(this.cityLastData);
    }
  }

}
