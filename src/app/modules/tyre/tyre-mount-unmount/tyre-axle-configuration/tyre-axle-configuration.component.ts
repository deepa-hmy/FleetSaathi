// import { CdkDragDrop } from '@angular/cdk/drag-drop';
// import {
//   ChangeDetectorRef,
//   Component,
//   EventEmitter,
//   Inject,
//   Input,
//   OnChanges,
//   Output,
//   SimpleChanges,
// } from '@angular/core';
// import { MatTableDataSource } from '@angular/material/table';
// import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
// import { TyreMountUnmountService } from '../tyre-mount-unmount.service';
// import { cloneDeep, includes } from 'lodash';
// import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
// import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
// import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
// import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
// import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
// import { TyreMountUnmountFormComponent } from '../tyre-mount-unmount-form/tyre-mount-unmount-form.component';
// import { T } from '@angular/cdk/keycodes';
// import { TyreSizeService } from '../../tyre-size/tyre-size.service';
// import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';

// @Component({
//   selector: 'app-tyre-axle-configuration',
//   templateUrl: './tyre-axle-configuration.component.html',
//   styleUrls: ['./tyre-axle-configuration.component.scss'],
// })
// export class TyreAxleConfigurationComponent implements OnChanges {
//   @Input() draggedItem: any = [];
//   @Input() vehicleInfo!: any;
//   @Input() axleConfig!: any;
//   @Input() mountingType: string;
//   @Input() action: string;
//   @Input() unmountSuccess = false;
//   @Input() doEditTimeConfig = true;
//   @Output() tyreDragEvet = new EventEmitter<any>();
//   @Output() mountunmount = new EventEmitter<any>();
//   @Output() saveAxleConfigEvent = new EventEmitter<vehicleAxleConfiguration[]>();
//   @Output() resetAxleConfigEvent = new EventEmitter<vehicleAxleConfiguration>();
//   @Output() unmountTyreEvent = new EventEmitter<vehicleAxleConfiguration>();

//   axleConfigFound = true;

//   sparesTyreCount: number = 0;
//   spareTyres = [{
//     id: '',
//     axle: '',
//     status: 'unmount',
//     position: '',
//     tyreId: '',
//     spareId: ''
//   }];

//   swapTyreData: any;
//   isDragging = false;
//   isRearConfig = false;
//   isFrontConfig = false;
//   isRHSLHSConfig = true;
//   isAxleConfig = true;
//   @Input() isDraggedItem: any = [];

//   // configuredAxleConfig = [
//   //   '0X2',
//   //   '2X4',
//   //   '2X6',
//   //   '2X8',
//   //   '3X6',
//   //   '3X10',
//   //   '3X12',
//   //   '3X8',
//   //   '4X8',
//   //   '4X12',
//   //   '4X14',
//   //   '5X18',
//   //   '6X22',
//   // ];

//   tyreMount = 'assets/img/tyre/mount.png';
//   tyreUnmount = 'assets/img/tyre/unmount.png';
//   tyreAxle = 'assets/img/tyre/tyre-axle.png';
//   configHistory: vehicleAxleConfiguration[] = [];
//   displayedColumns: string[] = [
//     'vehicleNo',
//     'tyreSN',
//     'axle',
//     'treadPosition',
//     'remove',
//   ];
//   dataSource: MatTableDataSource<vehicleAxleConfiguration>;
//   showEditTimeConfig = true;
//   configuredAxleConfig: any;
//   tyreEntry: any;
//   tyreBrands: any;
//   tyreSizeDataList: any;


//   constructor(private changeDetectorRefs: ChangeDetectorRef, private tyreMountUnmountService: TyreMountUnmountService,
//     @Inject(MAT_DIALOG_DATA) public data: any,
//     public dialogRef: MatDialogRef<TyreAxleConfigurationComponent>,
//     public dialog: MatDialog,
//     private vtmService: VehicleTypeMasterService,
//     private tyreEntryService: TyreEntryService,
//     private tyreSizeService: TyreSizeService
//     // private tyreMountUnmountFormComponent:TyreMountUnmountFormComponent
//   ) {

//     this.tyreMountUnmountService.vehicleInfos = this.data.vehicleInfo;
//     this.vtmService.axleConfigurations$.subscribe((data: any) => {
//       this.tyreMountUnmountService.configuredAxleConfig = data;
//       //console.log(`axleConfiguration :`, this.tyreMountUnmountService.configuredAxleConfig);
//     });
//     this.tyreEntryService.getAllTyreEntry().subscribe(data => {
//       this.tyreMountUnmountService.tyreEntry = data as TyreEntry[];
//     });

//     this.tyreEntryService.getTyreBrands().subscribe(data => {
//       this.tyreMountUnmountService.tyreBrands = data;
//     });


//     this.tyreSizeService.getAllTyreSize('').subscribe((data: any) => {
//       this.tyreMountUnmountService.tyreSizeDataList = data as TyreSize[];
//     });

//   }

//   ngOnInit(): void {
//     // console.log("doEditTimeConfig",this.doEditTimeConfig);
//     console.log("unmountSuccess",this.unmountSuccess);
//     // console.log("action",this.action);
//     console.log("mountingType",this.mountingType);
//     console.log("axleConfig",this.axleConfig);
//     console.log("vehicleInfo",this.tyreMountUnmountService.vehicleInfos);
//     // console.log("draggedItem",this.tyreMountUnmountService.draggedItems);
//     console.log("draggedItem",this.isDraggedItem);

//     this.mountingType  = this.data.mountingType;
//     this.axleConfig = this.data.axleConfig;
//     this.tyreMountUnmountService.draggedItems = this.tyreMountUnmountService.sortTyreDataByCurrentTime(this.data.draggedItem);
//     this.tyreMountUnmountService.vehicleInfos = this.data.vehicleInfo;
//     this.doEditTimeConfig = this.data.doEditTimeConfig;
//     this.action = this.data.action;
//     this.isDraggedItem = this.data.isDraggedItem;
//     if (!this.isDraggedItem) {
//       this.isDraggedItem = [];
//     }
//     if (this.data.action == 'edit' || this.data.action == 'view') {
//       if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
//       this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);

//     }
//     else {
//       if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
//       this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);

//     }

//     // this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.axleConfig);
//   }

//   ngOnChanges(changes: SimpleChanges): void {

//     //  if(this.action == 'edit' || this.action == 'view') {
//     //   if(!!this.tyreMountUnmountService.vehicleInfos) {this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration);}
//     //   this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
//     // } 
//     // else {
//     //   if(!!this.tyreMountUnmountService.vehicleInfos) {this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration);}
//     //   this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
//     // }
//     if (this.data.action == 'edit' || this.data.action == 'view') {
//       if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
//       this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
//     }
//     else {
//       console.log("ngOnchanges this.tyreMountUnmountService.vehicleInfos[1]", this.tyreMountUnmountService.vehicleInfos);
//       if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
//       this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
//     }
//   }

//   computeSplitPositions(): void {
//     this.tyreMountUnmountService.LHSTyres.forEach(item => {
//       if (item.tyres && item.tyres.length > 0) {
//         item.tyres.forEach((tyreItem, index) => {
//           tyreItem.splitPosition = this.splitPosition(item.tyres[index].position, item.axle) as any;
//         })
//       }
//     });

//     this.tyreMountUnmountService.RHSTyres.forEach(item => {
//       if (item.tyres && item.tyres.length > 0) {
//         item.tyres.forEach((tyreItem, index) => {
//           tyreItem.splitPosition = this.splitPosition(item.tyres[index].position, item.axle) as any;
//         })
//       }
//     });
//     this.tyreMountUnmountService.frontTyres.forEach(item => {
//       if (item.tyres && item.tyres.length > 0) {
//         item.tyres.forEach((tyreItem, index) => {
//           tyreItem.splitPosition = (item.tyres[index].position) as any;
//         })
//       }
//     });
//     this.tyreMountUnmountService.rearTyres.forEach(item => {
//       if (item.tyres && item.tyres.length > 0) {
//         item.tyres.forEach((tyreItem, index) => {
//           tyreItem.splitPosition = (item.tyres[index].position) as any;
//         })
//       }
//     });
//   }

//   splitPosition(position: string, axle: string): string[] {
//     return position.split(axle);
//   }

//   axleArray = [];
//   totalAxles = [
//     {
//       axle: 'A1',
//     },
//   ];

//   unmountedTyre = [
//     {
//       image: this.tyreMountUnmountService.tyreUnmount,
//       position: 'L1',
//     },
//   ];

//   LHSTyres = [
//     {
//       tyres: [
//         {
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: 'L1',
//           oddTyres: false,
//           tyreId: '',
//           splitPosition: []
//         },
//       ],
//       axle: 'A1'
//     },
//   ];

//   RHSTyres = [
//     {
//       tyres: [
//         {
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: 'R1',
//           oddTyres: false,
//           tyreId: '',
//           splitPosition: []
//         },
//       ],
//       axle: 'A1'
//     },
//   ];

//   frontTyres = [
//     {
//       tyres: [
//         {
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: 'F1',
//           oddTyres: false,
//           tyreId: '',
//           splitPosition: []
//         },
//       ],
//       axle: ''
//     },
//   ];
//   rearTyres = [
//     {
//       tyres: [
//         {
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: 'R1',
//           oddTyres: false,
//           tyreId: '',
//           splitPosition: []
//         },
//       ],
//       axle: ''
//     },
//   ];

//   sortTyreDataByCurrentTime(draggedItems: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
//     draggedItems?.sort((a: any, b: any) => {
//       const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
//       const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
//       console.log("latestTyreConfigs", timeA - timeB);
//       return timeA - timeB;

//     });
//     console.log("latestTyreConfigs", draggedItems);
//     return draggedItems;
//   }

//   drop(
//     event: DragEvent,
//     item: any,
//     mainItem: any,
//     location: 'onLeft' | 'onRight' | 'spares' | 'onFront' | 'onRear'
//   ) {
//     // console.log("item",item);
//     // console.log("mainItem",mainItem);
//     //  console.log("draggedItem",this.tyreMountUnmountService.draggedItems)
//     // console.log("draggedtempItem",this.swapTyreData);
//     const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => !x);
//     if (index1 !== -1) {
//       this.tyreMountUnmountService.draggedItems.splice(index1, 1);
//     }


//     //swap  start
//     if (this.tyreMountUnmountService.draggedItems && this.swapTyreData != undefined && (this.swapTyreData?.unmountTyre?.status === 'mount' || this.swapTyreData.status === 'mount') && (item.status === 'mount')) {

//       ///spare to tyre
//       if (location != "spares" && item.status === 'mount' && this.swapTyreData.unmountTyre.status === 'mount') {
//         if (this.swapTyreData?.unmountTyre?.position === item.position) {
//           this.tyreMountUnmountService.draggedItems.splice([this.tyreMountUnmountService.draggedItems.length - 1])
//           event.preventDefault();
//           return
//         }
//         let position = this.swapTyreData.spareId;
//         let tyreId = item.tyreId;



//         this.mountunmount.emit({ event, item: item, location: 'spares', unmountTyreObj: '', type: 'spareToTyre' });
//         //do entry for all tyres except Spares
//         let unmountTyreObj = mainItem;
//         unmountTyreObj.tyres.find((x: any) => x.position == item.position)!.tyreId = item.tyreId
//         unmountTyreObj.tyres.find((x: any) => x.position == item.position)!.status = 'mount'
//         unmountTyreObj.unmountTyre = item;

//         this.mountunmount.emit({ event, item: item, location: location, unmountTyre: unmountTyreObj, type: 'spareToTyre' });
//         console.log(this.swapTyreData);

//         //  location == 'onLeft'
//         //  ? (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //      x => x.position == item.position
//         //    )!.status = this.swapTyreData.status) &&
//         //    (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //      x => x.position == item.position
//         //    )!.tyreId = this.swapTyreData.tyreId) &&
//         //    (this.swapTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
//         //      ele => ele.axle == mainItem.axle
//         //    )!.tyres.find(x => x.position == item.position)!.position)
//         //  : (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //      x => x.position == item.position
//         //    )!.status = this.swapTyreData.status) &&
//         //    (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //      x => x.position == item.position
//         //    )!.tyreId = this.swapTyreData.tyreId) &&
//         //    (this.swapTyreData.spareId = this.tyreMountUnmountService.RHSTyres.find(
//         //      ele => ele.axle == mainItem.axle
//         //    )!.tyres.find(x => x.position == item.position)!.position);

//         if (location == 'onLeft') {
//           (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.swapTyreData.status) &&
//             (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.swapTyreData.tyreId) &&
//             (this.swapTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position)
//         }
//         else if (location == 'onRight') {
//           (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.swapTyreData.status) &&
//             (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.swapTyreData.tyreId) &&
//             (this.swapTyreData.spareId = this.tyreMountUnmountService.RHSTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position);
//         }
//         else if (location == 'onFront') {
//           (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.swapTyreData.status) &&
//             (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.swapTyreData.tyreId) &&
//             (this.swapTyreData.spareId = this.tyreMountUnmountService.frontTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position);
//         }
//         else {
//           {
//             (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.status = this.swapTyreData.status) &&
//               (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//                 x => x.position == item.position
//               )!.tyreId = this.swapTyreData.tyreId) &&
//               (this.swapTyreData.spareId = this.tyreMountUnmountService.rearTyres.find(
//                 ele => ele.axle == mainItem.axle
//               )!.tyres.find(x => x.position == item.position)!.position);
//           }
//         }




//         const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
//         const matches: RegExpMatchArray | null = this.swapTyreData?.position?.match(regexPattern);
//         let obj = {
//           vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//           tyreId: this.swapTyreData.tyreId,
//           axle: mainItem.axle != "" ? mainItem.axle || matches![1] : '',
//           treadPosition: item?.position || matches![2],
//           status: 'mount',
//           locationId: 'treadPosition',
//           unmountLocationType: '',
//           unmountReason: '',
//           currentTime: this.convertToUnixTimestamp(new Date())
//         };

//         const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
//         if (index !== -1) {
//           // Update the element at the found index
//           this.tyreMountUnmountService.draggedItems[index] = obj;
//         }
//         this.tyreMountUnmountService.configHistory.push(obj);
//         this.isDraggedItem.push(obj);


//         //do spare mount

//         let obj1 = {
//           vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//           tyreId: tyreId,
//           axle: '',
//           treadPosition: position,
//           status: 'mount',
//           locationId: 'treadPosition',
//           unmountLocationType: '',
//           unmountReason: '',
//           currentTime: this.convertToUnixTimestamp(new Date())
//         };
//         //  console.log(this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id));
//         const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id);
//         if (index1 !== -1) {
//           // Update the element at the found index
//           this.tyreMountUnmountService.draggedItems[index1] = obj1;
//         }
//         this.tyreMountUnmountService.configHistory.push(obj1);
//         this.isDraggedItem.push(obj1);  //to show border style maintain array 

//         // console.log(this.tyreMountUnmountService.draggedItems);
//         this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
//         this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
//         this.changeDetectorRefs.detectChanges();
//         this.tyreDragEvet.emit({ event, item });
//         this.showEditTimeConfig = false;
//         // console.log("dragdrop4",this.tyreMountUnmountService.draggedItems)
//         this.setSpares(this.tyreMountUnmountService.configHistory);
//         this.swapTyreData = undefined;

//       }
//       else {
//         if (item.status === 'mount' && this.swapTyreData.unmountTyre.status === 'mount') {
//           //tyre to spare
//           if (this.swapTyreData?.unmountTyre?.position === item.position) {
//             this.tyreMountUnmountService.draggedItems.splice([this.tyreMountUnmountService.draggedItems.length - 1])
//             event.preventDefault();
//             return
//           }

//           let RHSOrLHSTyreData = this.swapTyreData;
//           // console.log(this.swapTyreData);
//           // console.log( RHSOrLHSTyreData);


//           //unmount tyre   
//           this.mountunmount.emit({ event, item: item, location: '', unmountTyre: '', type: 'tyreToSpare' });
//           //do entry for LHS and RHS Tyre
//           let unmountTyreObj = {
//             tyreId: item.tyreId,
//             position: item.position,
//             status: item.status,
//             spareId: item.spareId
//           }
//           //unmount spare
//           this.mountunmount.emit({ event, item: item, location: location, unmountTyre: unmountTyreObj, type: 'tyreToSpare' });
//           //swap tyre to spare
//           // ----------------------------------------------------
//           //mount RHS , LHS,Front,Rear tyre

//           if (RHSOrLHSTyreData.unmountTyre.position.includes('L')) {
//             (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//               x => x.position == RHSOrLHSTyreData.unmountTyre.position
//             )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
//               (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//                 x => x.position == RHSOrLHSTyreData.unmountTyre.position
//               )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
//               (RHSOrLHSTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
//                 ele => ele.axle == RHSOrLHSTyreData.axle
//               )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position)
//           }
//           else if (RHSOrLHSTyreData.unmountTyre.position.includes('R') && RHSOrLHSTyreData.axle != "") {
//             (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//               x => x.position == RHSOrLHSTyreData.unmountTyre.position
//             )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
//               (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//                 x => x.position == RHSOrLHSTyreData.unmountTyre.position
//               )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
//               (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.RHSTyres.find(
//                 ele => ele.axle == RHSOrLHSTyreData.axle
//               )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);
//           }
//           else if (RHSOrLHSTyreData.unmountTyre.position.includes('F') && RHSOrLHSTyreData.axle === "") {
//             (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//               x => x.position == RHSOrLHSTyreData.unmountTyre.position
//             )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
//               (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//                 x => x.position == RHSOrLHSTyreData.unmountTyre.position
//               )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
//               (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.frontTyres.find(
//                 ele => ele.axle == RHSOrLHSTyreData.axle
//               )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);

//           }
//           else if (RHSOrLHSTyreData.unmountTyre.position.includes('R') && RHSOrLHSTyreData.axle === "") {
//             (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//               x => x.position == RHSOrLHSTyreData.unmountTyre.position
//             )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
//               (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
//                 x => x.position == RHSOrLHSTyreData.unmountTyre.position
//               )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
//               (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.rearTyres.find(
//                 ele => ele.axle == RHSOrLHSTyreData.axle
//               )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);

//           }


//           const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
//           const matches: RegExpMatchArray | null = RHSOrLHSTyreData.unmountTyre?.position?.match(regexPattern);
//           let obj = {
//             vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//             tyreId: item.tyreId,
//             axle: RHSOrLHSTyreData.axle != "" ? RHSOrLHSTyreData.axle || matches![1] : '',
//             treadPosition: RHSOrLHSTyreData.unmountTyre?.position || matches![2],
//             status: 'mount',
//             locationId: 'treadPosition',
//             unmountLocationType: '',
//             unmountReason: '',
//             currentTime: this.convertToUnixTimestamp(new Date())
//           };

//           const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
//           if (index !== -1) {
//             // Update the element at the found index
//             this.tyreMountUnmountService.draggedItems[index] = obj;
//           }
//           this.tyreMountUnmountService.configHistory.push(obj);
//           this.isDraggedItem.push(obj);  //to show border style maintain array 
//           //  console.log(obj)
//           //  console.log(this.tyreMountUnmountService.configHistory);

//           //do spare mount

//           let obj1 = {
//             vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//             tyreId: RHSOrLHSTyreData.unmountTyre.tyreId,
//             axle: '',
//             treadPosition: item.position,
//             status: 'mount',
//             locationId: 'treadPosition',
//             unmountLocationType: '',
//             unmountReason: '',
//             currentTime: this.convertToUnixTimestamp(new Date())
//           };
//           //  console.log(this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id));
//           const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id);
//           if (index1 !== -1) {
//             // Update the element at the found index
//             this.tyreMountUnmountService.draggedItems[index1] = obj1;
//           }
//           this.isDraggedItem.push(obj1);  //to show border style maintain array 
//           this.tyreMountUnmountService.configHistory.push(obj1);
//           //  console.log(this.tyreMountUnmountService.draggedItems);
//           this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
//           this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
//           this.changeDetectorRefs.detectChanges();
//           this.tyreDragEvet.emit({ event, item });
//           this.showEditTimeConfig = false;
//           this.setSpares(this.tyreMountUnmountService.configHistory);
//           this.swapTyreData = undefined;


//         }
//       }


//     }

//     //swap End
//     else {


//       if (this.swapTyreData != undefined && (this.swapTyreData.status === 'mount' || this.swapTyreData.unmountTyre.status === 'mount') && item.status === 'unmount') {
//         // console.log(this.swapTyreData);
//         // console.log(item);
//         this.swapTyreData = undefined;
//         event.preventDefault();
//         return
//       }
//       if (!!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].vehicleId && !this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position) {
//         event.preventDefault();
//         return
//       }

//       // console.log(this.tyreMountUnmountService.draggedItems)
//       if (!!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].vehicleId && !!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].axle && !!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].treadPosition) {
//         event.preventDefault();
//         return
//       }

//       // if( this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].isDragging){
//       //   this.isDragging=this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].isDragging;
//       // }

//       let unmountSpareObject: any = [];
//       if (location != 'spares') {
//         let targetTyre: any = [];

//         if (location === "onLeft") {
//           targetTyre = this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position)
//         }
//         else if (location === "onRight") {
//           targetTyre = this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
//         }
//         else if (location === "onFront") {
//           targetTyre = this.tyreMountUnmountService.frontTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
//         }
//         else if (location === "onRear") {
//           targetTyre = this.tyreMountUnmountService.rearTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
//         }

//         if (targetTyre && targetTyre.status === "mount") {
//           const tyreindex = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.tyreId && !x.id);
//           // console.log(" tyreindex", tyreindex)     
//           if (tyreindex !== -1) {
//             //  console.log("tyreDuplicate");
//             this.tyreMountUnmountService.draggedItems.splice(tyreindex, 1);
//           }
//           event.preventDefault();
//           // console.log("target mounted already")
//           return;

//         }


//         // const draggedTyre=this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length-1];
//         //  location == 'onLeft'
//         //    ? (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //        x => x.position == item.position
//         //      )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//         //      (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //        x => x.position == item.position
//         //      )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//         //      (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.LHSTyres.find(
//         //        ele => ele.axle == mainItem.axle
//         //      )!.tyres.find(x => x.position == item.position)!.position)
//         //    : (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //        x => x.position == item.position
//         //      )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//         //      (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//         //        x => x.position == item.position
//         //      )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//         //      (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.RHSTyres.find(
//         //        ele => ele.axle == mainItem.axle
//         //      )!.tyres.find(x => x.position == item.position)!.position);
//         if (location == 'onLeft') {
//           (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//             (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//             (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.LHSTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position)
//         }
//         else if (location == 'onRight') {
//           (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//             (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//             (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.RHSTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position);
//         }
//         else if (location == 'onFront') {
//           (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//             (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//             (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.frontTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position);

//         }
//         else if (location == 'onRear') {
//           (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//             x => x.position == item.position
//           )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
//             (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
//               x => x.position == item.position
//             )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
//             (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.rearTyres.find(
//               ele => ele.axle == mainItem.axle
//             )!.tyres.find(x => x.position == item.position)!.position);

//         }





//         const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
//         const matches: RegExpMatchArray | null = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.position?.match(regexPattern);


//         let obj = {
//           vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//           tyreId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId,
//           axle: mainItem.axle != '' ? mainItem?.axle || matches![1] : '',
//           treadPosition: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.position || matches![2],
//           status: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status,
//           locationId: 'treadPosition',
//           unmountLocationType: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountLocationType != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountLocationType : '',
//           unmountReason: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountReason != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountReason : '',
//           spareId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.spareId != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].spareId : '',
//           currentTime: this.convertToUnixTimestamp(new Date())
//         };

//         const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
//         if (index !== -1) {
//           // Update the element at the found index
//           this.tyreMountUnmountService.draggedItems[index] = obj;
//         }
//         this.tyreMountUnmountService.configHistory.push(obj);
//         this.isDraggedItem.push(obj);  //to show border style maintain array 
//         //console.log(this.isDraggedItem);
//         //  const image = event.target as HTMLImageElement;             
//         //  image.classList.add('droppable-area');
//       }
//       else {
//         // for spare tyre
//         let targetTyre: any = [];
//         targetTyre = this.tyreMountUnmountService.spareTyres.find(x => x.position === item.position);


//         if (targetTyre && targetTyre.status === "mount") {
//           const tyreindex = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.tyreId && !x.id);
//           // console.log(" tyreindex", tyreindex)     
//           if (tyreindex !== -1) {
//             //  console.log("tyreDuplicate");
//             this.tyreMountUnmountService.draggedItems.splice(tyreindex, 1);
//           }
//           event.preventDefault();
//           // console.log("target mounted already")
//           return;

//         }


//         let obj = {
//           vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
//           tyreId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId,
//           axle: '',
//           treadPosition: item.position,
//           status: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status,
//           locationId: 'treadPosition',
//           unmountLocationType: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountLocationType != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountLocationType : '',
//           unmountReason: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountReason != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountReason : '',
//           spareId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.spareId != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].spareId : '',
//           currentTime: this.convertToUnixTimestamp(new Date())
//         };

//         const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
//         if (index !== -1) {
//           // Update the element at the found index
//           this.tyreMountUnmountService.draggedItems[index] = obj;
//         }

//         this.tyreMountUnmountService.configHistory.push(obj);
//         this.isDraggedItem.push(obj);  //to show border style maintain array 
//         //  const image = event.target as HTMLImageElement;             
//         //  image.classList.add('droppable-area');


//       }
//       this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
//       this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
//       this.changeDetectorRefs.detectChanges();
//       this.tyreDragEvet.emit({ event, item });
//       this.showEditTimeConfig = false;
//       // console.log("dragdrop4",this.tyreMountUnmountService.draggedItems)
//       this.setSpares(this.tyreMountUnmountService.configHistory);


//     }


//   }

//   setEditTimeConfig(draggedItems: any) {
//     console.log("draggedItems", draggedItems)
//     // const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
//     // const matches: RegExpMatchArray | null =
//     //   draggedItem?.position?.match(regexPattern);
//     // if(this.doEditTimeConfig) {
//     if (!!draggedItems) {
//       draggedItems = this.tyreMountUnmountService.sortTyreDataByCurrentTime(this.tyreMountUnmountService.draggedItems);
//       draggedItems?.forEach((el: vehicleAxleConfiguration) => {
//         //this.deleteRecord(el);
//         if (el?.treadPosition?.includes('L')) {//Left Tyres
//           if (!this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == el.axle)) return;
//           this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.status = el.status;
//           this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.position = el.treadPosition;
//           this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.tyreId = el.tyreId;
//         } else if (el?.treadPosition?.includes('R') && el?.axle != '') {//Right Tyres
//           if (!this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == el.axle)) return;
//           this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.status = el.status;
//           this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.position = el.treadPosition;
//           this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.tyreId = el.tyreId;
//         }
//         else if (el?.treadPosition?.includes('F') && el?.axle === '') {//Front Tyres
//           if (!this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == el.axle)) return;
//           this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.status = el.status;
//           this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.position = el.treadPosition;
//           this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.tyreId = el.tyreId;
//         }
//         else if (el?.treadPosition?.includes('R') && el?.axle === '') {//Rear Tyres
//           if (!this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == el.axle)) return;
//           this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.status = el.status;
//           this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.position = el.treadPosition;
//           this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
//             x => x.position.includes(el.treadPosition)
//           )!.tyreId = el.tyreId;
//         }
//         else if (el?.treadPosition?.includes('S')) {//for spare tyres
//           if (this.tyreMountUnmountService.spareTyres && this.tyreMountUnmountService.spareTyres.length > 0) {
//             this.tyreMountUnmountService.spareTyres.find(ele => ele.position == el.treadPosition)!.status = el.status;
//             this.tyreMountUnmountService.spareTyres.find(ele => ele.position == el.treadPosition)!.tyreId = el.tyreId;
//           }
//         }
//       });
//       this.tyreMountUnmountService.configHistory = cloneDeep(this.tyreMountUnmountService.draggedItems);
//       this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
//       // console.log("onEdit",this.tyreMountUnmountService.draggedItems)
//       this.setSpares(this.tyreMountUnmountService.configHistory);
//     }
//     //  }
//   }

//   changeConfig(event: any) {
//     this.sparesTyreCount = this.tyreMountUnmountService.vehicleInfos[1]?.spareCount ?? 0;
//     this.createSpareTyre(this.tyreMountUnmountService.vehicleInfos[1]?.spareCount ?? 0);
//     this.tyreMountUnmountService.axleArray = [];
//     this.tyreMountUnmountService.axleArray = event?.split(/x/i) || event?.target?.value.split(/x/i);
//     // console.log("this.tyreMountUnmountService.axleArray",this.tyreMountUnmountService.axleArray);
//     // console.log("this.tyreMountUnmountService.configuredAxleConfig",this.tyreMountUnmountService.configuredAxleConfig);
//     if (this.tyreMountUnmountService.configuredAxleConfig.find((x: any) => x.value === event)) {
//       this.axleConfigFound = true;
//       if (this.tyreMountUnmountService.axleArray?.[0] === '0') {
//         if (this.tyreMountUnmountService.axleArray?.[1] === '2') {
//           this.pushTyresForFrontAndRare();
//           this.isFrontConfig = true;
//           this.isRearConfig = true;
//           this.isRHSLHSConfig = false;
//           this.isAxleConfig = false;
//         }
//       }
//       else if (this.tyreMountUnmountService.axleArray?.[0] === '1') {
//         if (this.tyreMountUnmountService.axleArray?.[1] === '3') {
//           this.pushTyresForFrontAndRare();
//           this.isFrontConfig = true;
//           this.isRearConfig = false;
//           this.isRHSLHSConfig = true;
//           this.isAxleConfig = true;
//         }

//       }
//       else if (this.tyreMountUnmountService.axleArray?.[0] == '2') {
//         this.setDefaultConfig();
//         if (this.tyreMountUnmountService.axleArray[1]?.[0] == '4') {
//           this.pushTyresForAxles(['A2'], [['L1']], [['R1']]);
//         }
//         if (this.tyreMountUnmountService.axleArray[1]?.[0] == '6' || this.tyreMountUnmountService.axleArray[1]?.[0] == '8') {
//           this.setOddTyresStyles(0, true);
//           this.pushTyresForAxles(
//             ['A2'],
//             [['L2', 'L1']],
//             [['R1', 'R2']]
//           );
//         }
//         if (this.tyreMountUnmountService.axleArray[1]?.[0] == '8') {
//           this.setOddTyresStyles(0, false);
//           this.tyreMountUnmountService.LHSTyres[0].tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'L2',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['L2'] as any

//           });
//           this.tyreMountUnmountService.RHSTyres[0]?.tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'R2',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['R2'] as any
//           });
//         }
//         this.tyreMountUnmountService.totalAxles.length == 1 && this.tyreMountUnmountService.totalAxles.push({ axle: 'A2' });
//       } else if (this.tyreMountUnmountService.axleArray?.[0] == '3') {
//         this.setDefaultConfig();
//         if (this.tyreMountUnmountService.axleArray[1] == '6') {
//           this.pushTyresForAxles(
//             ['A2', 'A3'],
//             [['L2'], ['L1']],
//             [['R1'], ['R1']]
//           );
//         }
//         if (this.tyreMountUnmountService.axleArray?.[1] == '8') {
//           this.setOddTyresStyles(0, true);
//           this.pushTyresForAxles(
//             ['A2', 'A3'],
//             [['L1'], ['L2', 'L1']],
//             [['R1'], ['R1', 'R2']]
//           );
//           this.setOddTyresStyles(1, true);
//         }
//         if (this.tyreMountUnmountService.axleArray?.[1] == '10' || this.tyreMountUnmountService.axleArray[1] == '12') {
//           this.setOddTyresStyles(0, true);
//           this.pushTyresForAxles(
//             ['A2', 'A3'],
//             [
//               ['L2', 'L1'],
//               ['L2', 'L1'],
//             ],
//             [
//               ['R1', 'R2'],
//               ['R1', 'R2'],
//             ]
//           );
//         }
//         if (this.tyreMountUnmountService.axleArray?.[1] == '12') {
//           this.setOddTyresStyles(0, false);
//           this.tyreMountUnmountService.LHSTyres[0].tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'L1',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['L1'] as any
//           });
//           this.tyreMountUnmountService.RHSTyres?.[0].tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'R2',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['R2'] as any
//           });
//         }
//         this.tyreMountUnmountService.totalAxles.length == 1 &&
//           this.tyreMountUnmountService.totalAxles.push({ axle: 'A2' }, { axle: 'A3' });
//       } else if (this.tyreMountUnmountService.axleArray?.[0] == '4') {
//         this.setDefaultConfig();
//         if (this.tyreMountUnmountService.axleArray?.[1] == '8') {
//           this.pushTyresForAxles(
//             ['A2', 'A3', 'A4'],
//             [['L1'], ['L2'], ['L1']],
//             [['R1'], ['R1'], ['R2']]
//           );
//         }
//         if (this.tyreMountUnmountService.axleArray[1] == '12') {
//           this.setOddTyresStyles(0, true);
//           this.pushTyresForAxles(
//             ['A2', 'A3', 'A4'],
//             [['L1'], ['L2', 'L1'], ['L2', 'L1']],
//             [['R1'], ['R1', 'R2'], ['R1', 'R2']]
//           );
//           this.setOddTyresStyles(1, true);
//         }
//         if (this.tyreMountUnmountService.axleArray[1] == '14') {
//           this.setOddTyresStyles(0, true);
//           this.pushTyresForAxles(
//             ['A2', 'A3', 'A4'],
//             [['L2'], ['L2', 'L1'], ['L2', 'L1']],
//             [['R1'], ['R1', 'R2'], ['R1', 'R2']]
//           );
//           this.setOddTyresStyles(1, true);
//         }
//         if (this.tyreMountUnmountService.axleArray?.[1] == '14') {
//           this.setOddTyresStyles(1, false);
//           this.tyreMountUnmountService.LHSTyres?.[1].tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'L1',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['L1'] as any
//           });
//           this.tyreMountUnmountService.RHSTyres?.[1].tyres.push({
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'R2',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: ['R2'] as any
//           });
//         }
//         this.tyreMountUnmountService.totalAxles.length == 1 &&
//           this.tyreMountUnmountService.totalAxles.push({ axle: 'A2' }, { axle: 'A3' }, { axle: 'A4' });
//       } else {
//         this.setDefaultConfig();
//       }
//     } else {
//       this.axleConfigFound = false;
//     }
//     this.computeSplitPositions();
//   }

//   pushTyresForAxles(axles: any[], LHTyres: any[], RHTyres: any[]) {
//     axles.forEach((axle, index) => {
//       this.tyreMountUnmountService.LHSTyres.push({
//         tyres: LHTyres[index].map((id: string) => ({
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: id,
//           tyreId: '',
//           splitPosition: []
//         })),
//         axle
//       });
//       this.tyreMountUnmountService.RHSTyres.push({
//         tyres: RHTyres[index].map((id: string) => ({
//           status: 'unmount',
//           //tyre:this.tyreMountUnmountService.tyreUnmount,
//           position: id,
//           tyreId: '',
//           splitPosition: []
//         })),
//         axle
//       });
//     });
//   }




//   pushTyresForFrontAndRare() {
//     (this.tyreMountUnmountService.frontTyres = [
//       {
//         tyres: [
//           {
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'F1',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: []
//           },
//         ],
//         axle: ''
//       },
//     ]),
//       (this.tyreMountUnmountService.rearTyres = [
//         {
//           tyres: [
//             {
//               status: 'unmount',
//               //tyre:this.tyreMountUnmountService.tyreUnmount,
//               position: 'R1',
//               oddTyres: false,
//               tyreId: '',
//               splitPosition: []
//             },
//           ],
//           axle: ''
//         },
//       ])

//   }

//   setDefaultConfig() {
//     (this.tyreMountUnmountService.LHSTyres = [
//       {
//         tyres: [
//           {
//             status: 'unmount',
//             //tyre:this.tyreMountUnmountService.tyreUnmount,
//             position: 'L1',
//             oddTyres: false,
//             tyreId: '',
//             splitPosition: []
//           },
//         ],
//         axle: 'A1'
//       },
//     ]),
//       (this.tyreMountUnmountService.RHSTyres = [
//         {
//           tyres: [
//             {
//               status: 'unmount',
//               //tyre:this.tyreMountUnmountService.tyreUnmount,
//               position: 'R1',
//               oddTyres: false,
//               tyreId: '',
//               splitPosition: []
//             },
//           ],
//           axle: 'A1'
//         },
//       ]);
//     this.tyreMountUnmountService.totalAxles = [
//       {
//         axle: 'A1',
//       },
//     ];
//   }




//   setOddTyresStyles(arrPosition: number, isOdd: boolean) {
//     this.tyreMountUnmountService.LHSTyres[arrPosition].tyres[0].oddTyres = isOdd;
//     this.tyreMountUnmountService.RHSTyres[arrPosition].tyres[0].oddTyres = isOdd;
//   }

//   onDragStart(event: DragEvent, item: any, i: any) {
//     if (i.status === 'mount') {
//       //i to find which tyre position unmount
//       item.unmountTyre = i;
//       const dragImage = this.createDragImage(this.tyreMount); // Create the drag image using canvas     
//       event.dataTransfer?.setDragImage(dragImage, 20, 20);  // Set the drag image  
//       event.dataTransfer?.setData('text', item.unmountTyre.tyreId.toString());
//       this.unmountTyreEvent.emit(item);
//       //console.log('onDragStart1',item);
//       this.swapTyreData = item;

//     }




//   }

//   createDragImage(tyre: any): HTMLImageElement {
//     // Create an image element for the drag image
//     const img = new Image();
//     img.src = tyre

//     // Create a canvas element to render the image and apply styles
//     const canvas = document.createElement('canvas');
//     const ctx = canvas.getContext('2d');  // Get the 2D context

//     // Ensure that the context is available
//     if (ctx) {
//       // Wait for the image to load before proceeding with drawing it to the canvas
//       // img.onload = () => {
//       const width = 35;
//       const aspectRatio = img.height / img.width;  // Get the aspect ratio of the original image
//       const height = width * aspectRatio;         // Calculate the height based on the aspect ratio

//       // Set the canvas dimensions
//       canvas.width = width;
//       canvas.height = height;

//       // Draw the image on the canvas with the new dimensions
//       ctx.drawImage(img, 0, 0, width, height);

//       // Apply the border style (dotted) on the canvas
//       ctx.strokeStyle = 'red';  // Blue border color
//       ctx.lineWidth = 2;            // Border thickness
//       ctx.setLineDash([5, 3]);      // Dotted line style
//       ctx.strokeRect(0, 0, canvas.width, canvas.height); // Draw the border

//       // Convert the canvas to an image URL (data URL)
//       const dragImage = new Image();
//       dragImage.src = canvas.toDataURL(); // Convert canvas to a base64 data URL

//       // // Once the drag image is fully loaded, set it as the drag image
//       // dragImage.onload = () => {
//       //   console.log('Custom drag image is ready!');
//       // };

//       // Return the image element to use it as the drag image
//       return dragImage;
//     };
//     // } else {
//     //   console.error('Failed to get 2D context for canvas');
//     //   return img;  // Return a plain image if the context creation fails
//     // }

//     // Return the image element, but it will load asynchronously
//     return img;
//   }

//   onDragOver(event: DragEvent) {
//     event.preventDefault();
//   }


//   saveAxle() {
//     // const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
//     // const matches: RegExpMatchArray | null = this.tyreMountUnmountService.draggedItems.position.match(regexPattern);
//     // let obj = {
//     //   vehicleNo: this.tyreMountUnmountService.vehicleInfos[0].numberPlate,
//     //   tyreSN: this.tyreMountUnmountService.draggedItems.tyreSN,
//     //   axle: matches![1],
//     //   treadPosition: matches![2],
//     //   status: this.tyreMountUnmountService.draggedItems.status,
//     // };
//     // this.saveAxleConfigEvent.emit(obj);
//   }

//   deleteRecord(element: vehicleAxleConfiguration) {
//     this.removeRow(element);
//     this.removeTyre(element);
//     //this.tyreMountUnmountService.configHistory.push(obj);
//     this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.dataSource.data);
//     this.resetAxleConfigEvent.emit(element);
//   }

//   removeTyre(element: vehicleAxleConfiguration) {
//     this.tyreMountUnmountService.configHistory = [];
//     //check if tyreposition is "S" Spares if not in spares then execute if condition 
//     if (this.isDraggedItem) {
//       const Index = (this.isDraggedItem.findIndex((x: any) => x.axle == element.axle && x?.treadPosition.includes(element.treadPosition)))
//       if (Index > -1) {
//         this.isDraggedItem.splice(Index);
//       }
//     }
//     if (!element?.treadPosition?.startsWith("S")) {
//       if (element?.treadPosition?.includes('L')) {//for LHS Tyres
//         (this.tyreMountUnmountService.LHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
//           (this.tyreMountUnmountService.LHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

//       }
//       else if (element?.treadPosition?.includes('R') && element?.axle != "") {// For RHS Tyres
//         (this.tyreMountUnmountService.RHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
//           (this.tyreMountUnmountService.RHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

//       }
//       else if (element?.treadPosition?.includes('F') && element?.axle === "") {//For Front Tyre
//         (this.tyreMountUnmountService.frontTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
//           (this.tyreMountUnmountService.frontTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

//       }
//       else if (element?.treadPosition?.includes('R') && element?.axle === "") { //For Rear Tyre
//         (this.tyreMountUnmountService.rearTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
//           (this.tyreMountUnmountService.rearTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

//       }

//     }
//     else {
//       if (this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)) { // For Spare Tyres       
//         this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)!.status = element.status;
//         this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)!.tyreId = element.tyreId;


//       }

//     }



//   }

//   removeRow(row: any) {
//     const index = this.tyreMountUnmountService.dataSource.data.indexOf(row);
//     this.deleteVehicleAxleConfiguartion(row.id, row.vehicleNo);
//     if (index > -1) {
//       this.tyreMountUnmountService.dataSource.data.splice(index, 1);
//       this.tyreMountUnmountService.dataSource._updateChangeSubscription(); // This line is required to refresh the MatTable
//     }
//   }

//   deleteVehicleAxleConfiguartion(id: string, numberPlate: string) {
//     this.tyreMountUnmountService.deleteVehicleAxleConfiguartion(id, numberPlate);
//   }

//   close(status?: string) {
//     this.dialogRef.close(status);
//     // if (this.hasChange) {
//     //   //show confirmation dialog
//     //   const enterAnimationDuration = '225ms';
//     //   const exitAnimationDuration = '225ms';
//     //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
//     //     width: '350px',
//     //     enterAnimationDuration,
//     //     exitAnimationDuration,
//     //     data: {
//     //       title: 'Are you sure?',
//     //       message: 'Do you want to discard the changes?',
//     //       confirmButtonText: 'Yes',
//     //       cancelButtonText: 'No',
//     //     },
//     //   });
//     //   consfirmDialogRef.afterClosed().subscribe(result => {
//     //     console.log(`Dialog result: ${result}`);
//     //     if (result) {
//     //       this.dialogRef.close(status);
//     //     }
//     //   });
//     // } else {
//     //   this.dialogRef.close(status);
//     // }
//   }

//   convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
//     const seconds = Math.floor(date.getTime() / 1000);
//     const nanoseconds = date.getMilliseconds() * 1_000_000;
//     return { seconds, nanoseconds };
//   }

//   getValueById(tyre: any) {
//     let value = ""
//     if (tyre.status === 'mount' && this.tyreMountUnmountService.tyreEntry) {
//       let tyreDetails: any = [];
//       tyreDetails = this.tyreMountUnmountService.tyreEntry?.find((x: any) => x.id === tyre.tyreId);
//       let tyreSN = this.tyreMountUnmountService.tyreEntry?.find((x: any) => x.id === tyre.tyreId)?.tyreId as string ?? '-';
//       let tyreBrand = this.tyreMountUnmountService.tyreBrands?.find((tyre: any) => tyre.id === tyreDetails.brandId)?.['value'] as string ?? '-';
//       let tyreSize = this.tyreMountUnmountService.tyreSizeDataList?.find((tyre: any) => tyre.id === tyreDetails.size)?.sizeCode as string ?? '-';
//       value = `${tyreSN}, ${tyreBrand}, ${tyreSize} `

//     }
//     return value

//   }

//   createSpareTyre(spareCount: number) {
//     this.tyreMountUnmountService.spareTyres = [];
//     for (let i = 0; i < spareCount; i++) {
//       const newSpareTyres = {
//         id: '',
//         axle: '',
//         status: 'unmount',
//         position: `S${i + 1}`,
//         tyreId: '',
//         spareId: `S${i + 1}`
//       }

//       this.tyreMountUnmountService.spareTyres.push(newSpareTyres);

//     }

//     return this.tyreMountUnmountService.spareTyres;

//   }

//   setSpares(data: any) {
//     ///console.log(data);
//     const spareData = this.tyreMountUnmountService.sortTyreDataByCurrentTime(data);
//     spareData?.forEach((el: vehicleAxleConfiguration) => {
//       //this.deleteRecord(el);
//       if (el?.treadPosition?.includes('S')) {
//         if (this.tyreMountUnmountService.spareTyres.find(ele => ele.position === el.treadPosition)) {
//           this.tyreMountUnmountService.spareTyres.find(ele => ele.position === el.treadPosition)!.status = el.status;
//           this.tyreMountUnmountService.spareTyres.find(ele => ele.position === el.treadPosition)!.tyreId = el.tyreId;


//         }

//       }

//     });

//   }







//   // Swap items within the target list
//   swapItems(list: any[], fromIndex: number, toIndex: number): void {
//     const [removed] = list.splice(fromIndex, 1);
//     list.splice(toIndex, 0, removed);
//   }


//   isTyreMounted(i: any, item: any, position: string): boolean {
//     if (this.isDraggedItem) {
//       const tyre = this.isDraggedItem.find((tyre: any) => tyre.tyreId === i.tyreId && tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'mount')
//       return tyre !== undefined;
//     }
//     return false;

//   }

//   isTyreStatus(i: any, item: any, position: string, status: string): string {
//     let tyreStatus = '';
//     if (this.isDraggedItem) {
//       const tyremount = this.isDraggedItem.some((tyre: any) => tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'mount')
//       const tyreunmount = this.isDraggedItem.some((tyre: any) => tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'unmount')

//       if (tyremount && status === 'mount') {
//         tyreStatus += 'tyremount-area ';
//       }
//       else if (tyreunmount && status === 'unmount') {
//         tyreStatus += ' tyreunmount-area';
//       }


//       return tyreStatus.trim();
//     }
//     return '';

//   }

//   setTyreUnmountMountStatusStyle(isDraggedItem: any) {

//     this.isDraggedItem = [...this.isDraggedItem, ...isDraggedItem];
//   }


// }


























import { CdkDragDrop } from '@angular/cdk/drag-drop';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreMountUnmountService } from '../tyre-mount-unmount.service';
import { cloneDeep, includes } from 'lodash';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreMountUnmountFormComponent } from '../tyre-mount-unmount-form/tyre-mount-unmount-form.component';
import { T } from '@angular/cdk/keycodes';
import { TyreSizeService } from '../../tyre-size/tyre-size.service';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';

@Component({
  selector: 'app-tyre-axle-configuration',
  templateUrl: './tyre-axle-configuration.component.html',
  styleUrls: ['./tyre-axle-configuration.component.scss'],
})
export class TyreAxleConfigurationComponent implements OnChanges {
  @Input() draggedItem: any = [];
  @Input() vehicleInfo!: any;
  @Input() axleConfig!: any;
  @Input() mountingType: string;
  @Input() action: string;
  @Input() unmountSuccess = false;
  @Input() doEditTimeConfig = true;
  @Output() tyreDragEvet = new EventEmitter<any>();
  @Output() mountunmount = new EventEmitter<any>();
  @Output() saveAxleConfigEvent = new EventEmitter<vehicleAxleConfiguration[]>();
  @Output() resetAxleConfigEvent = new EventEmitter<vehicleAxleConfiguration>();
  @Output() unmountTyreEvent = new EventEmitter<vehicleAxleConfiguration>();





  @Input() isDraggedItem: any = [];

  // configuredAxleConfig = [
  //   '0X2',
  //   '2X4',
  //   '2X6',
  //   '2X8',
  //   '3X6',
  //   '3X10',
  //   '3X12',
  //   '3X8',
  //   '4X8',
  //   '4X12',
  //   '4X14',
  //   '5X18',
  //   '6X22',
  // ];


  // configHistory: vehicleAxleConfiguration[] = [];
  displayedColumns: string[] = [
    'vehicleNo',
    'tyreSN',
    'axle',
    'treadPosition',
    'remove',
  ];

  axelConfigColumns: string[] = [  
   
    'axle',
    'treadPosition',
    'tyreSN'
    
  ];
  // dataSource: MatTableDataSource<vehicleAxleConfiguration>;
  showEditTimeConfig = true;
  // configuredAxleConfig: any;
  swapTyreData: any;



  constructor(private changeDetectorRefs: ChangeDetectorRef, public tyreMountUnmountService: TyreMountUnmountService,
    @Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<TyreAxleConfigurationComponent>,
    public dialog: MatDialog,
    private vtmService: VehicleTypeMasterService,
    private tyreEntryService: TyreEntryService,
    private tyreSizeService: TyreSizeService
    // private tyreMountUnmountFormComponent:TyreMountUnmountFormComponent
  ) {

    this.tyreMountUnmountService.vehicleInfos = this.data.vehicleInfo;
    console.log("this.data.vehicleInfo", this.tyreMountUnmountService.vehicleInfos);

    this.vtmService.axleConfigurations$.subscribe((data: any) => {
      this.tyreMountUnmountService.configuredAxleConfig = data;
      //console.log(`axleConfiguration :`, this.tyreMountUnmountService.configuredAxleConfig);
    });
    this.tyreEntryService.getAllTyreEntry().subscribe(data => {
      this.tyreMountUnmountService.tyreEntry = data as TyreEntry[];
    });

    this.tyreEntryService.getTyreBrands().subscribe(data => {
      this.tyreMountUnmountService.tyreBrands = data;
    });


    this.tyreSizeService.getAllTyreSize('').subscribe((data: any) => {
      this.tyreMountUnmountService.tyreSizeDataList = data as TyreSize[];
    });

  }

  ngOnInit(): void {
    // console.log("doEditTimeConfig",this.doEditTimeConfig);
    // console.log("unmountSuccess",this.unmountSuccess);
    // console.log("action",this.action);
    // console.log("mountingType",this.mountingType);
    // console.log("axleConfig",this.axleConfig);
    // console.log("vehicleInfo",this.tyreMountUnmountService.vehicleInfos);
    // console.log("draggedItem",this.tyreMountUnmountService.draggedItems);
    // console.log("draggedItem",this.isDraggedItem);
    this.tyreMountUnmountService.AxleTyresPosition = []; // Reset the data
    this.mountingType = this.data.mountingType;
    this.axleConfig = this.data.axleConfig;
    this.tyreMountUnmountService.draggedItems = this.tyreMountUnmountService.sortTyreDataByCurrentTime(this.data.draggedItem);
    console.log("sortTyreDataByCurrentTime this.tyreMountUnmountService.draggedItems",this.tyreMountUnmountService.draggedItems)
    this.tyreMountUnmountService.vehicleInfos = this.data.vehicleInfo;
    this.doEditTimeConfig = this.data.doEditTimeConfig;
    this.action = this.data.action;
    this.isDraggedItem = this.data.isDraggedItem;
    if (!this.isDraggedItem) {
      this.isDraggedItem = [];
    }
    if (this.data.action == 'edit' || this.data.action == 'view') {
      if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
      this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);

    }
    else {
      if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
      this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);

    }

    // this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.axleConfig);
  }

  ngOnChanges(changes: SimpleChanges): void {

    //  if(this.action == 'edit' || this.action == 'view') {
    //   if(!!this.tyreMountUnmountService.vehicleInfos) {this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration);}
    //   this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
    // } 
    // else {
    //   if(!!this.tyreMountUnmountService.vehicleInfos) {this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration);}
    //   this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
    // }
    if (this.data.action == 'edit' || this.data.action == 'view') {
      if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
      this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
    }
    else {
      console.log("ngOnchanges this.tyreMountUnmountService.vehicleInfos[1]", this.tyreMountUnmountService.vehicleInfos);
      console.log("ngOnchanges this.data.vehicleInfo[1]", this.data);
      if (!!this.tyreMountUnmountService.vehicleInfos) { this.tyreMountUnmountService.changeConfig(this.tyreMountUnmountService.vehicleInfos[1]?.axleConfiguration); }
      this.tyreMountUnmountService.setEditTimeConfig(this.tyreMountUnmountService.draggedItems);
    }
  }

 

  // axleArray = [];
  // totalAxles = [
  //   {
  //     axle: 'A1',
  //   },
  // ];

  unmountedTyre = [
    {
      image: this.tyreMountUnmountService.tyreUnmount,
      position: 'L1',
    },
  ];

  // LHSTyres = [
  //   {
  //     tyres: [
  //       {
  //         status: 'unmount',
  //         //tyre:this.tyreMountUnmountService.tyreUnmount,
  //         position: 'L1',
  //         oddTyres: false,
  //         tyreId: '',
  //         splitPosition: []
  //       },
  //     ],
  //     axle: 'A1'
  //   },
  // ];

  // RHSTyres = [
  //   {
  //     tyres: [
  //       {
  //         status: 'unmount',
  //         //tyre:this.tyreMountUnmountService.tyreUnmount,
  //         position: 'R1',
  //         oddTyres: false,
  //         tyreId: '',
  //         splitPosition: []
  //       },
  //     ],
  //     axle: 'A1'
  //   },
  // ];

  // frontTyres = [
  //   {
  //     tyres: [
  //       {
  //         status: 'unmount',
  //         //tyre:this.tyreMountUnmountService.tyreUnmount,
  //         position: 'F1',
  //         oddTyres: false,
  //         tyreId: '',
  //         splitPosition: []
  //       },
  //     ],
  //     axle: ''
  //   },
  // ];

  // rearTyres = [
  //   {
  //     tyres: [
  //       {
  //         status: 'unmount',
  //         //tyre:this.tyreMountUnmountService.tyreUnmount,
  //         position: 'R1',
  //         oddTyres: false,
  //         tyreId: '',
  //         splitPosition: []
  //       },
  //     ],
  //     axle: ''
  //   },
  // ];


  drop(
    event: DragEvent,
    item: any,
    mainItem: any,
    location: 'onLeft' | 'onRight' | 'spares' | 'onFront' | 'onRear'
  ) {
    // console.log("item",item);
    // console.log("mainItem",mainItem);
    //  console.log("draggedItem",this.tyreMountUnmountService.draggedItems)
    // console.log("draggedtempItem",this.swapTyreData);
    const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => !x);
    if (index1 !== -1) {
      this.tyreMountUnmountService.draggedItems.splice(index1, 1);
    }


    //swap  start
    if (this.tyreMountUnmountService.draggedItems && this.swapTyreData != undefined && (this.swapTyreData?.unmountTyre?.status === 'mount' || this.swapTyreData.status === 'mount') && (item.status === 'mount')) {

      ///spare to tyre
      if (location != "spares" && item.status === 'mount' && this.swapTyreData.unmountTyre.status === 'mount') {
        if (this.swapTyreData?.unmountTyre?.position === item.position) {
          this.tyreMountUnmountService.draggedItems.splice([this.tyreMountUnmountService.draggedItems.length - 1])
          event.preventDefault();
          return
        }
        let position = this.swapTyreData.spareId;
        let tyreId = item.tyreId;



        this.mountunmount.emit({ event, item: item, location: 'spares', unmountTyreObj: '', type: 'spareToTyre' });
        //do entry for all tyres except Spares
        let unmountTyreObj = mainItem;
        unmountTyreObj.tyres.find((x: any) => x.position == item.position)!.tyreId = item.tyreId
        unmountTyreObj.tyres.find((x: any) => x.position == item.position)!.status = 'mount'
        unmountTyreObj.unmountTyre = item;

        this.mountunmount.emit({ event, item: item, location: location, unmountTyre: unmountTyreObj, type: 'spareToTyre' });
        console.log(this.swapTyreData);

        //  location == 'onLeft'
        //  ? (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //      x => x.position == item.position
        //    )!.status = this.swapTyreData.status) &&
        //    (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //      x => x.position == item.position
        //    )!.tyreId = this.swapTyreData.tyreId) &&
        //    (this.swapTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
        //      ele => ele.axle == mainItem.axle
        //    )!.tyres.find(x => x.position == item.position)!.position)
        //  : (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //      x => x.position == item.position
        //    )!.status = this.swapTyreData.status) &&
        //    (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //      x => x.position == item.position
        //    )!.tyreId = this.swapTyreData.tyreId) &&
        //    (this.swapTyreData.spareId = this.tyreMountUnmountService.RHSTyres.find(
        //      ele => ele.axle == mainItem.axle
        //    )!.tyres.find(x => x.position == item.position)!.position);

        if (location == 'onLeft') {
          (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.swapTyreData.status) &&
            (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.swapTyreData.tyreId) &&
            (this.swapTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position)
        }
        else if (location == 'onRight') {
          (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.swapTyreData.status) &&
            (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.swapTyreData.tyreId) &&
            (this.swapTyreData.spareId = this.tyreMountUnmountService.RHSTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position);
        }
        else if (location == 'onFront') {
          (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.swapTyreData.status) &&
            (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.swapTyreData.tyreId) &&
            (this.swapTyreData.spareId = this.tyreMountUnmountService.frontTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position);
        }
        else {
          {
            (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.status = this.swapTyreData.status) &&
              (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
                x => x.position == item.position
              )!.tyreId = this.swapTyreData.tyreId) &&
              (this.swapTyreData.spareId = this.tyreMountUnmountService.rearTyres.find(
                ele => ele.axle == mainItem.axle
              )!.tyres.find(x => x.position == item.position)!.position);
          }
        }




        const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
        const matches: RegExpMatchArray | null = this.swapTyreData?.position?.match(regexPattern);
        let obj = {
          vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
          tyreId: this.swapTyreData.tyreId,
          axle: mainItem.axle != "" ? mainItem.axle || matches![1] : '',
          treadPosition: item?.position || matches![2],
          status: 'mount',
          locationId: 'treadPosition',
          unmountLocationType: '',
          unmountReason: '',
          currentTime: this.convertToUnixTimestamp(new Date())
        };

        const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
        if (index !== -1) {
          // Update the element at the found index
          this.tyreMountUnmountService.draggedItems[index] = obj;
        }
        this.tyreMountUnmountService.configHistory.push(obj);
        this.isDraggedItem.push(obj);


        //do spare mount

        let obj1 = {
          vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
          tyreId: tyreId,
          axle: '',
          treadPosition: position,
          status: 'mount',
          locationId: 'treadPosition',
          unmountLocationType: '',
          unmountReason: '',
          currentTime: this.convertToUnixTimestamp(new Date())
        };
        //  console.log(this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id));
        const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id);
        if (index1 !== -1) {
          // Update the element at the found index
          this.tyreMountUnmountService.draggedItems[index1] = obj1;
        }
        this.tyreMountUnmountService.configHistory.push(obj1);
        this.isDraggedItem.push(obj1);  //to show border style maintain array 

        // console.log(this.tyreMountUnmountService.draggedItems);
        this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
        this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
        this.changeDetectorRefs.detectChanges();
        this.tyreDragEvet.emit({ event, item });
        this.showEditTimeConfig = false;
        // console.log("dragdrop4",this.tyreMountUnmountService.draggedItems)
        this.tyreMountUnmountService.setSpares(this.tyreMountUnmountService.configHistory);
        this.swapTyreData = undefined;

      }
      else {
        if (item.status === 'mount' && this.swapTyreData.unmountTyre.status === 'mount') {
          //tyre to spare
          if (this.swapTyreData?.unmountTyre?.position === item.position) {
            this.tyreMountUnmountService.draggedItems.splice([this.tyreMountUnmountService.draggedItems.length - 1])
            event.preventDefault();
            return
          }

          let RHSOrLHSTyreData = this.swapTyreData;
          // console.log(this.swapTyreData);
          // console.log( RHSOrLHSTyreData);


          //unmount tyre   
          this.mountunmount.emit({ event, item: item, location: '', unmountTyre: '', type: 'tyreToSpare' });
          //do entry for LHS and RHS Tyre
          let unmountTyreObj = {
            tyreId: item.tyreId,
            position: item.position,
            status: item.status,
            spareId: item.spareId
          }
          //unmount spare
          this.mountunmount.emit({ event, item: item, location: location, unmountTyre: unmountTyreObj, type: 'tyreToSpare' });
          //swap tyre to spare
          // ----------------------------------------------------
          //mount RHS , LHS,Front,Rear tyre

          if (RHSOrLHSTyreData.unmountTyre.position.includes('L')) {
            (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
              x => x.position == RHSOrLHSTyreData.unmountTyre.position
            )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
              (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
                x => x.position == RHSOrLHSTyreData.unmountTyre.position
              )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
              (RHSOrLHSTyreData.position = this.tyreMountUnmountService.LHSTyres.find(
                ele => ele.axle == RHSOrLHSTyreData.axle
              )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position)
          }
          else if (RHSOrLHSTyreData.unmountTyre.position.includes('R') && RHSOrLHSTyreData.axle != "") {
            (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
              x => x.position == RHSOrLHSTyreData.unmountTyre.position
            )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
              (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
                x => x.position == RHSOrLHSTyreData.unmountTyre.position
              )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
              (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.RHSTyres.find(
                ele => ele.axle == RHSOrLHSTyreData.axle
              )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);
          }
          else if (RHSOrLHSTyreData.unmountTyre.position.includes('F') && RHSOrLHSTyreData.axle === "") {
            (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
              x => x.position == RHSOrLHSTyreData.unmountTyre.position
            )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
              (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
                x => x.position == RHSOrLHSTyreData.unmountTyre.position
              )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
              (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.frontTyres.find(
                ele => ele.axle == RHSOrLHSTyreData.axle
              )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);

          }
          else if (RHSOrLHSTyreData.unmountTyre.position.includes('R') && RHSOrLHSTyreData.axle === "") {
            (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
              x => x.position == RHSOrLHSTyreData.unmountTyre.position
            )!.status = RHSOrLHSTyreData.unmountTyre.status) &&
              (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == RHSOrLHSTyreData.axle)!.tyres.find(
                x => x.position == RHSOrLHSTyreData.unmountTyre.position
              )!.tyreId = RHSOrLHSTyreData.unmountTyre.tyreId) &&
              (RHSOrLHSTyreData.unmountTyre.position = this.tyreMountUnmountService.rearTyres.find(
                ele => ele.axle == RHSOrLHSTyreData.axle
              )!.tyres.find(x => x.position == RHSOrLHSTyreData.unmountTyre.position)!.position);

          }


          const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
          const matches: RegExpMatchArray | null = RHSOrLHSTyreData.unmountTyre?.position?.match(regexPattern);
          let obj = {
            vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
            tyreId: item.tyreId,
            axle: RHSOrLHSTyreData.axle != "" ? RHSOrLHSTyreData.axle || matches![1] : '',
            treadPosition: RHSOrLHSTyreData.unmountTyre?.position || matches![2],
            status: 'mount',
            locationId: 'treadPosition',
            unmountLocationType: '',
            unmountReason: '',
            currentTime: this.convertToUnixTimestamp(new Date())
          };

          const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
          if (index !== -1) {
            // Update the element at the found index
            this.tyreMountUnmountService.draggedItems[index] = obj;
          }
          this.tyreMountUnmountService.configHistory.push(obj);
          this.isDraggedItem.push(obj);  //to show border style maintain array 
          //  console.log(obj)
          //  console.log(this.tyreMountUnmountService.configHistory);

          //do spare mount

          let obj1 = {
            vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
            tyreId: RHSOrLHSTyreData.unmountTyre.tyreId,
            axle: '',
            treadPosition: item.position,
            status: 'mount',
            locationId: 'treadPosition',
            unmountLocationType: '',
            unmountReason: '',
            currentTime: this.convertToUnixTimestamp(new Date())
          };
          //  console.log(this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id));
          const index1 = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj1.tyreId && !x.id);
          if (index1 !== -1) {
            // Update the element at the found index
            this.tyreMountUnmountService.draggedItems[index1] = obj1;
          }
          this.isDraggedItem.push(obj1);  //to show border style maintain array 
          this.tyreMountUnmountService.configHistory.push(obj1);
          //  console.log(this.tyreMountUnmountService.draggedItems);
          this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
          this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
          this.changeDetectorRefs.detectChanges();
          this.tyreDragEvet.emit({ event, item });
          this.showEditTimeConfig = false;
          this.tyreMountUnmountService.setSpares(this.tyreMountUnmountService.configHistory);
          this.swapTyreData = undefined;


        }
      }


    }

    //swap End
    else {


      if (this.swapTyreData != undefined && (this.swapTyreData.status === 'mount' || this.swapTyreData.unmountTyre.status === 'mount') && item.status === 'unmount') {
        // console.log(this.swapTyreData);
        // console.log(item);
        this.swapTyreData = undefined;
        event.preventDefault();
        return
      }
      if (!!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].vehicleId && !this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position) {
        event.preventDefault();
        return
      }

      // console.log(this.tyreMountUnmountService.draggedItems)
      if (!!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].vehicleId && !!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].axle && !!this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].treadPosition) {
        event.preventDefault();
        return
      }

      // if( this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].isDragging){
      //   this.isDragging=this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].isDragging;
      // }

      let unmountSpareObject: any = [];
      if (location != 'spares') {
        let targetTyre: any = [];

        if (location === "onLeft") {
          targetTyre = this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position)
        }
        else if (location === "onRight") {
          targetTyre = this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
        }
        else if (location === "onFront") {
          targetTyre = this.tyreMountUnmountService.frontTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
        }
        else if (location === "onRear") {
          targetTyre = this.tyreMountUnmountService.rearTyres.find(ele => ele.axle === mainItem.axle)?.tyres.find(x => x.position === item.position);
        }

        if (targetTyre && targetTyre.status === "mount") {
          const tyreindex = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.tyreId && !x.id);
          // console.log(" tyreindex", tyreindex)     
          if (tyreindex !== -1) {
            //  console.log("tyreDuplicate");
            this.tyreMountUnmountService.draggedItems.splice(tyreindex, 1);
          }
          event.preventDefault();
          // console.log("target mounted already")
          return;

        }


        // const draggedTyre=this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length-1];
        //  location == 'onLeft'
        //    ? (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //        x => x.position == item.position
        //      )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
        //      (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //        x => x.position == item.position
        //      )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
        //      (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.LHSTyres.find(
        //        ele => ele.axle == mainItem.axle
        //      )!.tyres.find(x => x.position == item.position)!.position)
        //    : (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //        x => x.position == item.position
        //      )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
        //      (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
        //        x => x.position == item.position
        //      )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
        //      (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.RHSTyres.find(
        //        ele => ele.axle == mainItem.axle
        //      )!.tyres.find(x => x.position == item.position)!.position);
        if (location == 'onLeft') {
          (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
            (this.tyreMountUnmountService.LHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
            (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.LHSTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position)
        }
        else if (location == 'onRight') {
          (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
            (this.tyreMountUnmountService.RHSTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
            (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.RHSTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position);
        }
        else if (location == 'onFront') {
          (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
            (this.tyreMountUnmountService.frontTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
            (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.frontTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position);

        }
        else if (location == 'onRear') {
          (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
            x => x.position == item.position
          )!.status = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status) &&
            (this.tyreMountUnmountService.rearTyres.find(ele => ele.axle == mainItem.axle)!.tyres.find(
              x => x.position == item.position
            )!.tyreId = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId) &&
            (this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].position = this.tyreMountUnmountService.rearTyres.find(
              ele => ele.axle == mainItem.axle
            )!.tyres.find(x => x.position == item.position)!.position);

        }





        const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
        const matches: RegExpMatchArray | null = this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.position?.match(regexPattern);


        let obj = {
          vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
          tyreId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId,
          axle: mainItem.axle != '' ? mainItem?.axle || matches![1] : '',
          treadPosition: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.position || matches![2],
          status: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status,
          locationId: 'treadPosition',
          unmountLocationType: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountLocationType != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountLocationType : '',
          unmountReason: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountReason != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountReason : '',
          spareId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.spareId != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].spareId : '',
          currentTime: this.convertToUnixTimestamp(new Date())
        };

        const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
        if (index !== -1) {
          // Update the element at the found index
          this.tyreMountUnmountService.draggedItems[index] = obj;
        }
        this.tyreMountUnmountService.configHistory.push(obj);
        this.isDraggedItem.push(obj);  //to show border style maintain array 
        //console.log(this.isDraggedItem);
        //  const image = event.target as HTMLImageElement;             
        //  image.classList.add('droppable-area');
      }
      else {
        // for spare tyre
        let targetTyre: any = [];
        targetTyre = this.tyreMountUnmountService.spareTyres.find(x => x.position === item.position);


        if (targetTyre && targetTyre.status === "mount") {
          const tyreindex = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.tyreId && !x.id);
          // console.log(" tyreindex", tyreindex)     
          if (tyreindex !== -1) {
            //  console.log("tyreDuplicate");
            this.tyreMountUnmountService.draggedItems.splice(tyreindex, 1);
          }
          event.preventDefault();
          // console.log("target mounted already")
          return;

        }


        let obj = {
          vehicleId: this.tyreMountUnmountService.vehicleInfos[0].id,
          tyreId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].tyreId,
          axle: '',
          treadPosition: item.position,
          status: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].status,
          locationId: 'treadPosition',
          unmountLocationType: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountLocationType != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountLocationType : '',
          unmountReason: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.unmountReason != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].unmountReason : '',
          spareId: this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1]?.spareId != undefined ? this.tyreMountUnmountService.draggedItems[this.tyreMountUnmountService.draggedItems.length - 1].spareId : '',
          currentTime: this.convertToUnixTimestamp(new Date())
        };

        const index = this.tyreMountUnmountService.draggedItems.findIndex((x: any) => x.tyreId === obj.tyreId && !x.id);
        if (index !== -1) {
          // Update the element at the found index
          this.tyreMountUnmountService.draggedItems[index] = obj;
        }

        this.tyreMountUnmountService.configHistory.push(obj);
        this.isDraggedItem.push(obj);  //to show border style maintain array 
        //  const image = event.target as HTMLImageElement;             
        //  image.classList.add('droppable-area');


      }
      this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.configHistory);
      this.tyreMountUnmountService.dataSource = new MatTableDataSource(this.tyreMountUnmountService.configHistory);
      this.changeDetectorRefs.detectChanges();
      this.tyreDragEvet.emit({ event, item });
      this.showEditTimeConfig = false;
      // console.log("dragdrop4",this.tyreMountUnmountService.draggedItems)
      this.tyreMountUnmountService.setSpares(this.tyreMountUnmountService.configHistory);

    }


  }





  onDragStart(event: DragEvent, item: any, i: any) {
    if (i.status === 'mount') {
      //i to find which tyre position unmount
      item.unmountTyre = i;
      const dragImage = this.createDragImage(this.tyreMountUnmountService.tyreMount); // Create the drag image using canvas     
      event.dataTransfer?.setDragImage(dragImage, 20, 20);  // Set the drag image  
      event.dataTransfer?.setData('text', item.unmountTyre.tyreId.toString());
      this.unmountTyreEvent.emit(item);
      //console.log('onDragStart1',item);
      this.swapTyreData = item;

    }




  }

  createDragImage(tyre: any): HTMLImageElement {
    // Create an image element for the drag image
    const img = new Image();
    img.src = tyre

    // Create a canvas element to render the image and apply styles
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');  // Get the 2D context

    // Ensure that the context is available
    if (ctx) {
      // Wait for the image to load before proceeding with drawing it to the canvas
      // img.onload = () => {
      const width = 35;
      const aspectRatio = img.height / img.width;  // Get the aspect ratio of the original image
      const height = width * aspectRatio;         // Calculate the height based on the aspect ratio

      // Set the canvas dimensions
      canvas.width = width;
      canvas.height = height;

      // Draw the image on the canvas with the new dimensions
      ctx.drawImage(img, 0, 0, width, height);

      // Apply the border style (dotted) on the canvas
      ctx.strokeStyle = 'red';  // Blue border color
      ctx.lineWidth = 2;            // Border thickness
      ctx.setLineDash([5, 3]);      // Dotted line style
      ctx.strokeRect(0, 0, canvas.width, canvas.height); // Draw the border

      // Convert the canvas to an image URL (data URL)
      const dragImage = new Image();
      dragImage.src = canvas.toDataURL(); // Convert canvas to a base64 data URL

      // // Once the drag image is fully loaded, set it as the drag image
      // dragImage.onload = () => {
      //   console.log('Custom drag image is ready!');
      // };

      // Return the image element to use it as the drag image
      return dragImage;
    };
    // } else {
    //   console.error('Failed to get 2D context for canvas');
    //   return img;  // Return a plain image if the context creation fails
    // }

    // Return the image element, but it will load asynchronously
    return img;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }


  saveAxle() {
    // const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
    // const matches: RegExpMatchArray | null = this.tyreMountUnmountService.draggedItems.position.match(regexPattern);
    // let obj = {
    //   vehicleNo: this.tyreMountUnmountService.vehicleInfos[0].numberPlate,
    //   tyreSN: this.tyreMountUnmountService.draggedItems.tyreSN,
    //   axle: matches![1],
    //   treadPosition: matches![2],
    //   status: this.tyreMountUnmountService.draggedItems.status,
    // };
    // this.saveAxleConfigEvent.emit(obj);
  }

  deleteRecord(element: vehicleAxleConfiguration) {
    this.removeRow(element);
    this.removeTyre(element);
    //this.tyreMountUnmountService.configHistory.push(obj);
    this.saveAxleConfigEvent.emit(this.tyreMountUnmountService.dataSource.data);
    this.resetAxleConfigEvent.emit(element);
  }

  removeTyre(element: vehicleAxleConfiguration) {
    this.tyreMountUnmountService.configHistory = [];
    //check if tyreposition is "S" Spares if not in spares then execute if condition 
    if (this.isDraggedItem) {
      const Index = (this.isDraggedItem.findIndex((x: any) => x.axle == element.axle && x?.treadPosition.includes(element.treadPosition)))
      if (Index > -1) {
        this.isDraggedItem.splice(Index);
      }
    }
    if (!element?.treadPosition?.startsWith("S")) {
      if (element?.treadPosition?.includes('L')) {//for LHS Tyres
        (this.tyreMountUnmountService.LHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
          (this.tyreMountUnmountService.LHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

      }
      else if (element?.treadPosition?.includes('R') && element?.axle != "") {// For RHS Tyres
        (this.tyreMountUnmountService.RHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
          (this.tyreMountUnmountService.RHSTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

      }
      else if (element?.treadPosition?.includes('F') && element?.axle === "") {//For Front Tyre
        (this.tyreMountUnmountService.frontTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
          (this.tyreMountUnmountService.frontTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

      }
      else if (element?.treadPosition?.includes('R') && element?.axle === "") { //For Rear Tyre
        (this.tyreMountUnmountService.rearTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.status = 'unmount') &&
          (this.tyreMountUnmountService.rearTyres.find(x => x.axle == element.axle)!.tyres.find(y => y.position.includes(element.treadPosition))!.tyreId = '')

      }

    }
    else {
      if (this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)) { // For Spare Tyres       
        this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)!.status = element.status;
        this.tyreMountUnmountService.spareTyres.find(ele => ele.position === element.treadPosition)!.tyreId = element.tyreId;


      }

    }



  }

  removeRow(row: any) {
    const index = this.tyreMountUnmountService.dataSource.data.indexOf(row);
    this.deleteVehicleAxleConfiguartion(row.id, row.vehicleNo);
    if (index > -1) {
      this.tyreMountUnmountService.dataSource.data.splice(index, 1);
      this.tyreMountUnmountService.dataSource._updateChangeSubscription(); // This line is required to refresh the MatTable
    }
  }

  deleteVehicleAxleConfiguartion(id: string, numberPlate: string) {
    this.tyreMountUnmountService.deleteVehicleAxleConfiguartion(id, numberPlate);
  }

  close(status?: string) {
    this.dialogRef.close(status);
    this.tyreMountUnmountService.clearAxleTyresPosition();
    // if (this.hasChange) {
    //   //show confirmation dialog
    //   const enterAnimationDuration = '225ms';
    //   const exitAnimationDuration = '225ms';
    //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
    //     width: '350px',
    //     enterAnimationDuration,
    //     exitAnimationDuration,
    //     data: {
    //       title: 'Are you sure?',
    //       message: 'Do you want to discard the changes?',
    //       confirmButtonText: 'Yes',
    //       cancelButtonText: 'No',
    //     },
    //   });
    //   consfirmDialogRef.afterClosed().subscribe(result => {
    //     console.log(`Dialog result: ${result}`);
    //     if (result) {
    //       this.dialogRef.close(status);
    //     }
    //   });
    // } else {
    //   this.dialogRef.close(status);
    // }
  }

  convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
    const seconds = Math.floor(date.getTime() / 1000);
    const nanoseconds = date.getMilliseconds() * 1_000_000;
    return { seconds, nanoseconds };
  }

  getValueById(tyre: any) {
    let value = ""
    if (tyre.status === 'mount' && this.tyreMountUnmountService.tyreEntry) {
      let tyreDetails: any = [];
      tyreDetails = this.tyreMountUnmountService.tyreEntry?.find((x: any) => x.id === tyre.tyreId);
      let tyreSN = this.tyreMountUnmountService.tyreEntry?.find((x: any) => x.id === tyre.tyreId)?.tyreId as string ?? '-';
      let tyreBrand = this.tyreMountUnmountService.tyreBrands?.find((tyre: any) => tyre.id === tyreDetails?.brandId)?.['value'] as string ?? '-';
      let tyreSize = this.tyreMountUnmountService.tyreSizeDataList?.find((tyre: any) => tyre.id === tyreDetails?.size)?.sizeCode as string ?? '-';
      value = `${tyreSN}, ${tyreBrand}, ${tyreSize} `

    }
   
    return value

  }

  getTyreSN(element:any){
    let value='';
    if ( this.tyreMountUnmountService.tyreEntry && element.status==='mount') {
      value = this.tyreMountUnmountService.tyreEntry?.find((x: any) => x.id === element.tyreId)?.tyreId as string ?? '-';
    }
    return value??'';
  }









  // Swap items within the target list
  swapItems(list: any[], fromIndex: number, toIndex: number): void {
    const [removed] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, removed);
  }


  isTyreMounted(i: any, item: any, position: string): boolean {
    if (this.isDraggedItem) {
      const tyre = this.isDraggedItem.find((tyre: any) => tyre.tyreId === i.tyreId && tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'mount')
      return tyre !== undefined;
    }
    return false;

  }

  isTyreStatus(i: any, item: any, position: string, status: string): string {
    let tyreStatus = '';
    if (this.isDraggedItem) {
      const tyremount = this.isDraggedItem.some((tyre: any) => tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'mount')
      const tyreunmount = this.isDraggedItem.some((tyre: any) => tyre.treadPosition === i.position && tyre.axle === item.axle && tyre.status === 'unmount')

      if (tyremount && status === 'mount') {
        tyreStatus += 'tyremount-area ';
      }
      else if (tyreunmount && status === 'unmount') {
        tyreStatus += ' tyreunmount-area';
      }


      return tyreStatus.trim();
    }
    return '';

  }

  setTyreUnmountMountStatusStyle(isDraggedItem: any) {

    this.isDraggedItem = [...this.isDraggedItem, ...isDraggedItem];
  }


  ngOnDestroy(): void {
    // Clear or reset the AxleTyresPosition data
    this.tyreMountUnmountService.clearAxleTyresPosition();
    console.log('Component destroyed and data cleared.');
  }

}


