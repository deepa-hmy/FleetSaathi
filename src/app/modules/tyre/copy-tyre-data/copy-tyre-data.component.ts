import { Component } from '@angular/core';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { MatTableDataSource } from '@angular/material/table';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { TyreSizeService } from '../tyre-size/tyre-size.service';

@Component({
  selector: 'app-copy-tyre-data',
  templateUrl: './copy-tyre-data.component.html',
  styleUrls: ['./copy-tyre-data.component.scss']
})
export class CopyTyreDataComponent {
  dataSource = new MatTableDataSource<TyreEntry>();
  tyreData: any;
  displayedColumns: string[] = [];
  tyreSizeData: TyreSize[] = [];

  defaultColumns: string[] = [
    'tyreId',
    'brandId',
    'model',
    'size',
  ];
  tyreModals: any;
  tyreBrands: any;

  constructor(
    private tyreEntryService: TyreEntryService,
    private dialogRef: MatDialogRef<CopyTyreDataComponent>,
    private tyreSizeService: TyreSizeService,
  ) {

    this.tyreEntryService.getAllTyreEntry().subscribe(data => {
      this.tyreData = data as TyreEntry[];
      this.dataSource.data = data as TyreEntry[];
    });


    this.tyreEntryService.tyreModals$.subscribe(res => {
      this.tyreModals = res;
      console.log("this.tyreModels", res);

      // this.allTyreBrands = res
    })

    this.tyreEntryService.tyreBrands$.subscribe(res => {
      this.tyreBrands = res;
      this.tyreBrands = res
      console.log("this.tyreBrands", res);
    })

    this.getTyreSize()
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  close(status?: string) {
    this.dialogRef.close(status);
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  getTyreSize() {
    this.tyreSizeService.getAllTyreSize().subscribe(data => {
      this.tyreSizeData = data as TyreSize[];
    });
  }

  getData(data: any) {
    this.dialogRef.close(data);
  }


  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'tyreId',
      header: 'Tyre id',
      cell: (element: TyreEntry) => `${element.tyreId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'brandId',
    //   header: 'Brand',
    //   cell: (element: TyreEntry) => `${element.brandId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },

    {
      columnDef: 'brandId',
      header: 'Brand',
      cell: (element: TyreEntry) => {
        let brand = this.tyreBrands?.find((item: any) => item.id === element?.brandId)
        return brand ? brand.value : ""
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'model',
      header: 'Model',
      cell: (element: TyreEntry) => {
        let model = this.tyreModals?.find((item: any) => item.id === element?.modelId)
        return model ? model.value : ""
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'model',
    //   header: 'Model',
    //   cell: (element: TyreEntry) => `${element.modelId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'size',
      header: 'Size',
      cell: (element: TyreEntry) => {
        const size = this.tyreSizeData.find(
          (item: any) => item.id === element.size
        );
        return size ? size.sizeCode : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];
}
