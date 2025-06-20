import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { TyreEntryService } from 'src/app/modules/tyre/tyre-entry/tyre-entry.service';
import { TyreSizeService } from 'src/app/modules/tyre/tyre-size/tyre-size.service';

@Component({
  selector: 'app-tyre-card',
  templateUrl: './tyre-card.component.html',
  styleUrls: ['./tyre-card.component.scss']
})
export class TyreCardComponent implements AfterViewInit {

  tyreEntryData: any;
  tyreBrandsData: any;
  tyreModelsData: any;
  tyreSizeData: any;

  constructor(
    private tyreEntryService: TyreEntryService,
    private tyreSizeService: TyreSizeService

  ) {

    if (this.pageName === 'TyreMountUnmount') {
      console.log("tyreList", this.tyreData);
      this.tempTyreList = this.tyreData;
      this.originalTyreList = this.tyreData;
    }
    //get All required Collection Data
    combineLatest({
      tyreEntryData: this.tyreEntryService.getAllTyreEntry(),
      tyreBrands: this.tyreEntryService.getTyreBrands(),
      tyreModels: this.tyreEntryService.getModelsFromTyreEntry(),
      tyreSizeData: this.tyreSizeService.getAllTyreSize("Active")
    }).subscribe(({ tyreEntryData, tyreBrands, tyreModels, tyreSizeData
    }) => {
      this.tyreEntryData = tyreEntryData;
      this.tyreBrandsData = tyreBrands;
      this.tyreModelsData = tyreModels;
      this.tyreSizeData = tyreSizeData;
    })


    console.log("tyreData", this.tyreData)
  }

  tempTyreList: any = [];
  originalTyreList: any = []
  @ViewChild('filterValue2') filterValue2: ElementRef;
  destroy$: Subject<boolean> = new Subject<boolean>();
  @Input() action: string;
  @Input() selectedTyre: any;
  @Input() TyreList: any[];
  @Input() filterTyreData: any;
  @Input() tyreData: any;
  @Input() pageName: any;

  @Output() tyreSelected = new EventEmitter<any>();
  @Output() tyreDeselected = new EventEmitter<any>();
  @Output() filterApplied = new EventEmitter<string>();
  @Output() inputFocus = new EventEmitter<string>();
  @Output() inputBlur = new EventEmitter<string>();

  ngOnChanges(changes: SimpleChanges): void {
    // console.log('changes', changes);
    // console.log("tyreList",this.tyreData);
    if (this.pageName === 'TyreMountUnmount') {
      // console.log("tyreList",this.tyreData);   
      this.tempTyreList = this.tyreData;
      this.originalTyreList = this.tyreData;
    }

  }

  ngOnInit() {
    // console.log("action123", this.action);

    if (this.pageName === 'TyreMountUnmount') {
      //console.log("tyreList",this.tyreData);   

    }
    else {
      this.tyreEntryService
        .getAllTyreEntry()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: res => {
            // console.log({ res });      
            this.tempTyreList = this.tyreEntryData ? this.tyreEntryData : res;
            this.originalTyreList = this.tyreEntryData ? this.tyreEntryData : res;
            // this.originalVehicleList = res;
            // console.log("tempVehicleList", this.tempTyreList);
          },
          error: err => {
            console.log(err);
          },
        });
    }
  }

  ngAfterViewInit(): void {
    if (this.action === "create") {

      setTimeout(() => {
        if (this.filterValue2) {
          this.filterValue2?.nativeElement?.focus({ preventScroll: true })
        }
      }, 200);
    }
    // console.log("tyreList",this.tyreData);

  }


  applyFilter(event: KeyboardEvent, filterInput: HTMLInputElement) {
    const filterText = filterInput.value.trim().toLowerCase();

    if (filterText !== '') {
      this.tempTyreList = this.originalTyreList.filter((x: any) => {
        return (
          x?.tyreId?.trim().toLowerCase().includes(filterText) ||
          x?.tyreBrand?.trim().toLowerCase().includes(filterText) ||
          x?.tyreModel?.trim().toLowerCase().includes(filterText) ||
          x?.tyreSize?.trim().toLowerCase().includes(filterText)
        );
      });
    } else {
      this.tempTyreList = [...this.originalTyreList]; // Reset to full list if no filter
    }

    // console.log('this.tempVehicleList', this.tempVehicleList);
  }


  selectTyre(tyre: any) {
    this.tyreSelected.emit(tyre);
  }


  deSelectTyre(tyre: any) {
    this.tyreDeselected.emit(tyre);
  }

  onInputFocus(value: string) {
    // Handle focus if needed
    this.inputFocus.emit(value)
  }

  onInputBlur(value: string) {
    // Handle blur if needed
    this.inputBlur.emit(value)
  }




  getValueUsingId(id: any, type: any) {
    let value = "";
    if (type === 'tyreBrand') {
      value = this.tyreBrandsData?.find((tyreBrand: any) => tyreBrand['id'] === id)?.['value'] ?? '';
    }
    else if (type === 'tyreModel') {

      value = this.tyreModelsData?.find((tyreModals: any) => tyreModals['id'] === id)?.['value'] ?? '';
    }
    else if (type === 'tyreSN') {
      value = this.tyreEntryData.find((x: any) => x.id === id)?.tyreId as string ?? '';
    }
    else if (type === 'tyreSize') {
      value = this.tyreSizeData?.find((size: any) => size.id === id)?.sizeCode ?? '';
    }
    return value;
  }

  ngOnDestroy(): void {
    this.destroy$.next(true);
  }


}
