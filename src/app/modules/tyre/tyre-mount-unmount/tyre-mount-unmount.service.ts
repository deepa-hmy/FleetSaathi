import { inject, Injectable } from '@angular/core';
import { doc, DocumentData, DocumentReference, Firestore, getDoc, orderBy, where } from '@angular/fire/firestore';
import { Observable, firstValueFrom, map } from 'rxjs';
import {
  TyreMountUnmount,
  vehicleAxleConfiguration,
} from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { MatTableDataSource } from '@angular/material/table';
import { cloneDeep, includes } from 'lodash';
import { M } from '@angular/cdk/keycodes';
import * as moment from 'moment';
import { OdometerService } from 'src/app/shared/services/odometer.service';

@Injectable({
  providedIn: 'root',
})
export class TyreMountUnmountService {
  tyreMountUnmount$: Observable<DocumentData[]>;
  draggedItems: any = [];
  vehicleAxleConfiguartion$: Observable<DocumentData[]>;
  filteredVehicleAxleConfiguartion$: Observable<DocumentData[]>;
  filteredTyreLocation$: Observable<DocumentData[]>;
  tyreEntry: any;
  tyreBrands: any;
  tyreSizeDataList: any;
  db: Firestore = inject(Firestore); // inject Cloud Firestore


  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private odometerService: OdometerService,
    private tyreEntryService: TyreEntryService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreMountUnmount();
  }

  //create tyreMountUnmount
  /**
   * Creates a new tyre mount/unmount
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  // async createTyreMountUnmount(formData: TyreMountUnmount) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'tyre',
  //     page: 'Tyre Mount Unmount',
  //     action: 'create',
  //     title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
  //   };
  //   //check if duplicate employee/driver name exists
  //   // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
  //   //   'tyreMountUnmount',
  //   //   'vehicle',
  //   //   formData.vehicle.toString()
  //   // );
  //   // if (nameExists) {
  //   //   this.toasterService.showToasterWithAction(
  //   //     'Tyre Mount/Unmount Creation Failed: Duplicate Tyre',
  //   //     'Ok'
  //   //   );
  //   //   return false;
  //   // }
  //   return this.backendService
  //     .addDocumentNew('tyreMountUnmount', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       // the documentReference provides access to the newly created document
  //       console.log('tyreMountUnmount success', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Tyre Mount/Unmount Entry Created');
  //       this.saveDocIdInFileUpload(documentReference);
  //       this.updateTyreLocation(formData,'Add');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('creatTyreMount error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Tyre Mount/Unmount Creation Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
  tyreMount = 'assets/img/tyre/mount.png';
  tyreUnmount = 'assets/img/tyre/unmount.png';
  tyreAxle = 'assets/img/tyre/tyre-axle.png';
  vehicleInfos: any
  AxleTyresPosition: { axle: any; position: any; status: any; tyreId: any }[] = [];

  axleArray = [];
  totalAxles = [
    {
      axle: 'A1',
    },
  ];

  unmountedTyre = [
    {
      image: this.tyreUnmount,
      position: 'L1',
    },
  ];

  LHSTyres = [
    {
      tyres: [
        {
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: 'L1',
          oddTyres: false,
          tyreId: '',
          splitPosition: []
        },
      ],
      axle: 'A1'
    },
  ];

  RHSTyres = [
    {
      tyres: [
        {
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: 'R1',
          oddTyres: false,
          tyreId: '',
          splitPosition: []
        },
      ],
      axle: 'A1'
    },
  ];

  frontTyres = [
    {
      tyres: [
        {
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: 'F1',
          oddTyres: false,
          tyreId: '',
          splitPosition: []
        },
      ],
      axle: ''
    },
  ];
  rearTyres = [
    {
      tyres: [
        {
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: 'R1',
          oddTyres: false,
          tyreId: '',
          splitPosition: []
        },
      ],
      axle: ''
    },
  ];

  sparesTyreCount: number = 0;
  spareTyres = [{
    id: '',
    axle: '',
    status: 'unmount',
    position: '',
    tyreId: '',
    spareId: ''
  }];

  configHistory: vehicleAxleConfiguration[] = [];
  dataSource: MatTableDataSource<vehicleAxleConfiguration>;
  configuredAxleConfig: any;
  axleConfigFound = false;
  isDragging = false;
  isRearConfig = false;
  isFrontConfig = false;
  isRHSLHSConfig = false;
  isAxleConfig = false;


  setConfigFlagForPosition(axleConfig: any) {
    if (axleConfig[0] === '0' && axleConfig[1] === '2') {
      this.isFrontConfig = true;
      this.isRearConfig = true;
      this.isRHSLHSConfig = false;
      this.isAxleConfig = false;
    }
    else if (axleConfig[0] === '1' && axleConfig[1] === '3') {
      this.isFrontConfig = true;
      this.isRearConfig = false;
      this.isRHSLHSConfig = true;
      this.isAxleConfig = true;
    }
    else {
      this.isFrontConfig = false;
      this.isRearConfig = false;
      this.isRHSLHSConfig = true;
      this.isAxleConfig = true;
    }
  }

  changeConfig(event: any) {
    this.sparesTyreCount = this.vehicleInfos[1]?.spareCount ?? 0;
    this.createSpareTyre(this.vehicleInfos[1]?.spareCount ?? 0);
    this.axleArray = [];
    this.axleArray = event?.split(/x/i) || event?.target?.value.split(/x/i);
    // console.log("this.axleArray",this.axleArray);
    // console.log("this.configuredAxleConfig",this.configuredAxleConfig);
    if (this.configuredAxleConfig?.find((x: any) => x.value === event)) {
      this.axleConfigFound = true;
      this.setConfigFlagForPosition(this.axleArray);
      if (this.axleArray?.[0] === '0') {
        if (this.axleArray?.[1] === '2') {
          this.pushTyresForFrontAndRare();

        }
      }
      else if (this.axleArray?.[0] === '1') {
        if (this.axleArray?.[1] === '3') {
          this.pushTyresForFrontAndRare();

        }

      }
      else if (this.axleArray?.[0] == '2') {
        this.setDefaultConfig();
        if (this.axleArray[1]?.[0] == '4') {
          this.pushTyresForAxles(['A2'], [['L1']], [['R1']]);
        }
        if (this.axleArray[1]?.[0] == '6' || this.axleArray[1]?.[0] == '8') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2'],
            [['L2', 'L1']],
            [['R1', 'R2']]
          );
        }
        if (this.axleArray[1]?.[0] == '8') {

          this.setOddTyresStyles(0, false);
          this.LHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L2',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['L2'] as any

          });
          this.RHSTyres[0]?.tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['R2'] as any
          });
        }
        this.totalAxles.length == 1 && this.totalAxles.push({ axle: 'A2' });
      } else if (this.axleArray?.[0] == '3') {

        this.setDefaultConfig();
        if (this.axleArray[1] == '6') {
          this.pushTyresForAxles(
            ['A2', 'A3'],
            [['L2'], ['L1']],
            [['R1'], ['R1']]
          );
        }
        if (this.axleArray?.[1] == '8') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3'],
            [['L1'], ['L2', 'L1']],
            [['R1'], ['R1', 'R2']]
          );
          this.setOddTyresStyles(1, true);
        }
        if (this.axleArray?.[1] == '10' || this.axleArray[1] == '12') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3'],
            [
              ['L2', 'L1'],
              ['L2', 'L1'],
            ],
            [
              ['R1', 'R2'],
              ['R1', 'R2'],
            ]
          );
        }
        if (this.axleArray?.[1] == '12') {
          this.setOddTyresStyles(0, false);
          this.LHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['L1'] as any
          });
          this.RHSTyres?.[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['R2'] as any
          });
        }
        this.totalAxles.length == 1 &&
          this.totalAxles.push({ axle: 'A2' }, { axle: 'A3' });
      } else if (this.axleArray?.[0] == '4') {

        this.setDefaultConfig();
        if (this.axleArray?.[1] == '8') {
          this.pushTyresForAxles(
            ['A2', 'A3', 'A4'],
            [['L1'], ['L2'], ['L1']],
            [['R1'], ['R1'], ['R2']]
          );
        }
        if (this.axleArray[1] == '12') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3', 'A4'],
            [['L1'], ['L2', 'L1'], ['L2', 'L1']],
            [['R1'], ['R1', 'R2'], ['R1', 'R2']]
          );
          this.setOddTyresStyles(1, true);
        }
        if (this.axleArray[1] == '14') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3', 'A4'],
            [['L2'], ['L2', 'L1'], ['L2', 'L1']],
            [['R1'], ['R1', 'R2'], ['R1', 'R2']]
          );
          this.setOddTyresStyles(1, true);
        }
        if (this.axleArray?.[1] == '14') {
          this.setOddTyresStyles(1, false);
          this.LHSTyres?.[1].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['L1'] as any
          });
          this.RHSTyres?.[1].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            splitPosition: ['R2'] as any
          });
        }
        this.totalAxles.length == 1 &&
          this.totalAxles.push({ axle: 'A2' }, { axle: 'A3' }, { axle: 'A4' });
      } else {
        this.setDefaultConfig();
      }
    } else {
      this.axleConfigFound = false;
    }
    this.computeSplitPositions();
  }


  pushTyresForFrontAndRare() {
    (this.frontTyres = [
      {
        tyres: [
          {
            status: 'unmount',
            //tyre:this.tyreMountUnmountService.tyreUnmount,
            position: 'F1',
            oddTyres: false,
            tyreId: '',
            splitPosition: []
          },
        ],
        axle: ''
      },
    ]),
      (this.rearTyres = [
        {
          tyres: [
            {
              status: 'unmount',
              //tyre:this.tyreMountUnmountService.tyreUnmount,
              position: 'R1',
              oddTyres: false,
              tyreId: '',
              splitPosition: []
            },
          ],
          axle: ''
        },
      ])

  }

  pushTyresForAxles(axles: any[], LHTyres: any[], RHTyres: any[]) {
    axles.forEach((axle, index) => {
      this.LHSTyres.push({
        tyres: LHTyres[index].map((id: string) => ({
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: id,
          tyreId: '',
          splitPosition: []
        })),
        axle
      });
      this.RHSTyres.push({
        tyres: RHTyres[index].map((id: string) => ({
          status: 'unmount',
          //tyre:this.tyreMountUnmountService.tyreUnmount,
          position: id,
          tyreId: '',
          splitPosition: []
        })),
        axle
      });
    });
  }


  setDefaultConfig() {
    (this.LHSTyres = [
      {
        tyres: [
          {
            status: 'unmount',
            //tyre:this.tyreMountUnmountService.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            splitPosition: []
          },
        ],
        axle: 'A1'
      },
    ]),
      (this.RHSTyres = [
        {
          tyres: [
            {
              status: 'unmount',
              //tyre:this.tyreMountUnmountService.tyreUnmount,
              position: 'R1',
              oddTyres: false,
              tyreId: '',
              splitPosition: []
            },
          ],
          axle: 'A1'
        },
      ]);
    this.totalAxles = [
      {
        axle: 'A1',
      },
    ];
  }



  setOddTyresStyles(arrPosition: number, isOdd: boolean) {
    this.LHSTyres[arrPosition].tyres[0].oddTyres = isOdd;
    this.RHSTyres[arrPosition].tyres[0].oddTyres = isOdd;
  }


  createSpareTyre(spareCount: number) {
    this.spareTyres = [];
    for (let i = 0; i < spareCount; i++) {
      const newSpareTyres = {
        id: '',
        axle: '',
        status: 'unmount',
        position: `S${i + 1}`,
        tyreId: '',
        spareId: `S${i + 1}`
      }

      this.spareTyres.push(newSpareTyres);

    }

    return this.spareTyres;

  }


  computeSplitPositions(): void {
    this.LHSTyres.forEach(item => {
      if (item.tyres && item.tyres.length > 0) {
        item.tyres.forEach((tyreItem, index) => {
          tyreItem.splitPosition = this.splitPosition(item.tyres[index].position, item.axle) as any;
        })
      }
    });

    this.RHSTyres.forEach(item => {
      if (item.tyres && item.tyres.length > 0) {
        item.tyres.forEach((tyreItem, index) => {
          tyreItem.splitPosition = this.splitPosition(item.tyres[index].position, item.axle) as any;
        })
      }
    });
    this.frontTyres.forEach(item => {
      if (item.tyres && item.tyres.length > 0) {
        item.tyres.forEach((tyreItem, index) => {
          tyreItem.splitPosition = (item.tyres[index].position) as any;
        })
      }
    });
    this.rearTyres.forEach(item => {
      if (item.tyres && item.tyres.length > 0) {
        item.tyres.forEach((tyreItem, index) => {
          tyreItem.splitPosition = (item.tyres[index].position) as any;
        })
      }
    });
  }


  splitPosition(position: string, axle: string): string[] {
    return position.split(axle);
  }

  setEditTimeConfig(draggedItems: any) {


    // const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
    // const matches: RegExpMatchArray | null =
    //   draggedItem?.position?.match(regexPattern);
    // if(this.doEditTimeConfig) {
    if (!!draggedItems) {
      console.log("draggedItemsxyz", draggedItems);
      console.log("this.draggedItemsxyz", this.draggedItems);

      draggedItems = this.sortTyreDataByCurrentTime(this.draggedItems);

      draggedItems?.forEach((el: vehicleAxleConfiguration) => {
        //this.deleteRecord(el);
        if (el?.treadPosition?.includes('L')) {//Left Tyres
          if (!this.LHSTyres.find(ele => ele.axle == el.axle)) return;
          this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.status = el.status;
          this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.position = el.treadPosition;
          this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.tyreId = el.tyreId;
        } else if (el?.treadPosition?.includes('R') && el?.axle != '') {//Right Tyres
          if (!this.RHSTyres.find(ele => ele.axle == el.axle)) return;
          this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.status = el.status;
          this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.position = el.treadPosition;
          this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.tyreId = el.tyreId;
        }
        else if (el?.treadPosition?.includes('F') && el?.axle === '') {//Front Tyres
          if (!this.frontTyres.find(ele => ele.axle == el.axle)) return;
          this.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.status = el.status;
          this.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.position = el.treadPosition;
          this.frontTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.tyreId = el.tyreId;
        }
        else if (el?.treadPosition?.includes('R') && el?.axle === '') {//Rear Tyres
          if (!this.rearTyres.find(ele => ele.axle == el.axle)) return;
          this.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.status = el.status;
          this.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.position = el.treadPosition;
          this.rearTyres.find(ele => ele.axle == el.axle)!.tyres.find(
            x => x.position.includes(el.treadPosition)
          )!.tyreId = el.tyreId;
        }
        else if (el?.treadPosition?.includes('S')) {//for spare tyres
          if (this.spareTyres && this.spareTyres.length > 0) {
            this.spareTyres.find(ele => ele.position == el.treadPosition)!.status = el.status;
            this.spareTyres.find(ele => ele.position == el.treadPosition)!.tyreId = el.tyreId;
          }
        }
      });
      this.configHistory = cloneDeep(this.draggedItems);
      this.dataSource = new MatTableDataSource(this.configHistory);
      // console.log("onEdit",this.draggedItem)
      this.setSpares(this.configHistory);
      this.getAxleTyreConfigForVehicle();
    }


    //  }
  }



  getAxleTyreConfigForVehicle() {
    this.AxleTyresPosition = [];
    console.log("this.LHSTyres", this.LHSTyres);
    console.log("this.RHSTyres", this.RHSTyres);
    console.log("this.frontTyres", this.frontTyres);
    console.log("this.rearTyres", this.rearTyres);
    let LHSTyres = this.LHSTyres;
    let RHSTyres = this.RHSTyres;
    let FrontTyres = this.frontTyres;
    let RearTyres = this.rearTyres;
    if (this.vehicleInfos?.[1]?.axleConfiguration) {
      console.log("this.vehicleInfo[123]", this.vehicleInfos);

      let AxleConfig = this.vehicleInfos[1]?.axleConfiguration.split(/x/i) || this.vehicleInfos[1]?.axleConfiguration.split(/x/i);
      if (AxleConfig?.[0] === '0') {
        if (AxleConfig?.[1] === '2') {
          LHSTyres = [];
          RHSTyres = [];
        }
      }
      else if (AxleConfig?.[0] === '1') {
        if (AxleConfig?.[1] === '3') {

          RearTyres = [];
        }
      }
      else {
        FrontTyres = [];
        RearTyres = [];
      }


      // Check for LHSTyres
      LHSTyres.forEach((tyreData: any) => {
        const LeftTyres = tyreData.tyres
        LeftTyres.forEach((tyre: any) => {
          this.AxleTyresPosition.push({
            axle: tyreData.axle,
            position: tyre.position,
            status: tyre.status,
            tyreId: tyre.tyreId,
          });
        });
      });

      // Check for RHSTyres
      RHSTyres.forEach((tyreData: any) => {
        const RightTyres = tyreData.tyres
        RightTyres.forEach((tyre: any) => {
          this.AxleTyresPosition.push({
            axle: tyreData.axle,
            position: tyre.position,
            status: tyre.status,
            tyreId: tyre.tyreId,
          });
        });
      });

      // Check for frontTyres
      FrontTyres.forEach((tyreData: any) => {
        const FrontTyres = tyreData.tyres
        FrontTyres.forEach((tyre: any) => {
          this.AxleTyresPosition.push({
            axle: tyreData.axle,
            position: tyre.position,
            status: tyre.status,
            tyreId: tyre.tyreId,
          });
        });
      });

      // Check for rearTyres
      RearTyres.forEach((tyreData: any) => {
        const RearTyres = tyreData.tyres
        RearTyres.forEach((tyre: any) => {
          this.AxleTyresPosition.push({
            axle: tyreData.axle,
            position: tyre.position,
            status: tyre.status,
            tyreId: tyre.tyreId,
          });
        });
      });

      //For Spares  
      if (this.spareTyres && this.spareTyres.length > 0) {
        this.spareTyres.forEach((tyreData: any) => {

          this.AxleTyresPosition.push({
            axle: '', // No axle for spare tyres
            position: tyreData.position,
            status: tyreData.status,
            tyreId: tyreData.tyreId,
          });
        });
      }
    }

    // this.AxleTyresPosition: { axle: any; position: any; status: any; tyreId: any; }[] = [];


    console.log("this.AxleTyresPosition :", this.AxleTyresPosition);
    return this.AxleTyresPosition;

  }




  sortTyreDataByCurrentTime(draggedItems: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
    draggedItems?.sort((a: any, b: any) => {
      const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
      const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
      return timeA - timeB;
    });
    return draggedItems;
  }


  async createTyreMountUnmount(formData: TyreMountUnmount) {
    this.toasterService.showLoader('Creating...');
    this.vehicleInfos

    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'create',
      title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
    };

    // Create an array to hold the axle configuration data (with IDs)
    const axleConfigData = [];

    try {
      // Assuming formData contains axle configurations and we need to create them
      for (const axleConfig of formData.axleConfiguration) {
        const vehicleAxleConfig = await this.createVehicleAxleConfiguartion(axleConfig);

        if (vehicleAxleConfig instanceof DocumentReference) {
          // Push the entire axle configuration data, including the document reference ID, into the array
          axleConfigData.push({
            ...axleConfig, // retain the original axle configuration data
            id: vehicleAxleConfig.id, // add the ID from the created document
          });
        } else {
          throw new Error('Failed to create axle configuration');
        }
      }

      // Replace the axleConfig field in the form data with the array of created axle configuration data (with IDs)
      formData.axleConfiguration = axleConfigData;

      // Now proceed with creating the Tyre Mount/Unmount entry
      this.convertMomentToDate(formData);
      // console.log('Before saving, mountUnmountDate:', formData.mountUnmountDate);
      return this.backendService
        .addDocumentNew('tyreMountUnmount', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // The documentReference provides access to the newly created document
          getDoc(documentReference).then(async (docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'tyre',
                page: 'Tyre Mount Unmount',
                collection: 'tyreMountUnmount',
                action: 'create',
              };
              dataWithId['vehicleValue'] = dataWithId.vehcileId
              dataWithId['date'] = dataWithId.mountUnmountDate;
              await this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
            }
          })
          console.log('Tyre Mount/Unmount success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Tyre Mount/Unmount Entry Created');
          this.saveDocIdInFileUpload(documentReference);
          this.updateTyreLocation(formData, 'Add', formData.vehicleId);
          return true;
        })
        .catch(error => {
          console.error('createTyreMountUnmount error', error);
          this.toasterService.showToasterWithAction(
            'Tyre Mount/Unmount Creation Failed',
            'Ok'
          );
          return false;
        });

    } catch (error) {
      console.error('Error creating tyre mount/unmount or axle configurations:', error);
      this.toasterService.closeLoader();
      this.toasterService.showToasterWithAction(
        'Tyre Mount/Unmount Creation Failed',
        'Ok'
      );
      return false;
    }
  }


  setSpares(data: any) {
    ///console.log(data);
    const spareData = this.sortTyreDataByCurrentTime(data);
    spareData?.forEach((el: vehicleAxleConfiguration) => {
      //this.deleteRecord(el);
      if (el?.treadPosition?.includes('S')) {
        if (this.spareTyres.find(ele => ele.position === el.treadPosition)) {
          this.spareTyres.find(ele => ele.position === el.treadPosition)!.status = el.status;
          this.spareTyres.find(ele => ele.position === el.treadPosition)!.tyreId = el.tyreId;
        }

      }

    });

  }
  clearAllTyreState()
{
  this.AxleTyresPosition = []; // Reset the data
  this.LHSTyres = [];
this.RHSTyres = [];
this.frontTyres = [];
this.rearTyres = [];
this.spareTyres = [];
}
  clearAxleTyresPosition() {
    this.AxleTyresPosition = []; // Reset the data
   
    console.log('AxleTyresPosition cleared.');
  }

  //get tyreMountUnmount
  /**
   * Gets the data for tyre mount/unmount
   * @returns Observable of documents
   * @example
   * getTyreMountUnmount().subscribe((document) => {
   * console.log('getTyreMountUnmount', document);
   * });
   *
   * */
  getAllTyreMountUnmount(type?: string) {
    let q: any = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]

    if (type && type === "Active") {
      q.push(where('status', '==', "Active"))
      // this.tyreMountUnmount$ =
      //   this.backendService.getCollection('tyreMountUnmount', q);
      // return this.tyreMountUnmount$;
    }
    if (type && type === "both") {
      // const q = [where('status', '!=', "Delete")]
      this.tyreMountUnmount$ = this.backendService.getCollection('tyreMountUnmount', q).pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );

      return this.tyreMountUnmount$;

    }

    q.push(orderBy('mountUnmountDate', 'asc'))
    // const q = [where('status', 'in', ["Active", "Inactive"])]
    this.tyreMountUnmount$ =
      this.backendService.getCollection('tyreMountUnmount', q);
    return this.tyreMountUnmount$;

  }

  // get single tyreMountUnmount
  /**
   * Gets the data for a tyre mount/unmount
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreMountUnmount('1234567890').subscribe((document) => {
   *  console.log('getTyreMountUnmount', document);
   * });
   * */
  getTyreMountUnmount(id: string) {
    return this.backendService.getDocument('tyreMountUnmount', id);
  }

  //update tyreMountUnmount
  /**
   * Updates a tyre mount/unmount
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreMountUnmount(formData).then((success) => {
   * console.log('updateTyreMountUnmount', success);
   * });
   * */

  async updateTyreMountUnmount(id: string, formData: TyreMountUnmount, deleteAxleConfigArray: any, activityCompareData: any) {
    console.log('updateTyreMountUnmount', formData);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'update',
      title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
      documentId: id,
    };

    // Check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreMountUnmount',
      'vehicle',
      formData.vehicleId.toString(),
      id
    );

    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Mount/Unmount Updation Failed: Duplicate Record',
        'Ok'
      );
      return false;
    }

    // Ensure deleteAxleConfigArray is iterable
    if (Array.isArray(deleteAxleConfigArray)) {
      for (const axleConfig of deleteAxleConfigArray) {
        await this.deleteVehicleAxleConfiguartion(axleConfig.id, axleConfig.vehicleId);
      }
    } else {
      console.warn('deleteAxleConfigArray is not iterable. Expected an array.');
      // Handle the error, or set it to an empty array if needed
      deleteAxleConfigArray = [];
    }

    return this.backendService
      .updateDocumentNew('tyreMountUnmount', id, formData, activityObj, activityCompareData)
      .then((documentReference: any) => {
        getDoc(documentReference).then(async (docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            console.log("documentReference dataWithId", dataWithId);
            let activityObj = {
              module: 'tyre',
              page: 'Tyre Mount Unmount',
              collection: 'tyreMountUnmount',
              action: 'update',
            };
            dataWithId['vehicleValue'] = dataWithId.vehcileId
            dataWithId['date'] = dataWithId.mountUnmountDate;
            await this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
          }
        })
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre mount/unmount Updated');
        this.updateTyreLocation(deleteAxleConfigArray, 'Edit', formData.vehicleId);
        return true;
      })
      .catch(error => {
        console.error('updateTyreMountUnmount error', error);
        this.toasterService.showToasterWithAction(
          'Tyre mount/unmount Update Failed',
          'Ok'
        );
        return false;
      });
  }
  // async updateTyreMountUnmount(id: string, formData: TyreMountUnmount,deleteAxleConfigArray:any) {
  //   console.log('updateTyreMountUnmount', formData);
  //   this.toasterService.showLoader('Updating...');
  //   const activityObj = {
  //     module: 'tyre',
  //     page: 'Tyre Mount Unmount',
  //     action: 'update',
  //     title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
  //     documentId: id,
  //   };
  //   //check if duplicate employee/driver name exists
  //   const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
  //     'tyreMountUnmount',
  //     'vehicle',
  //     formData.vehicleId.toString(),
  //     id
  //   );
  //   if (nameExists) {
  //     this.toasterService.showToasterWithAction(
  //       'Tyre Mount/Unmount Updation Failed: Duplicate Record',
  //       'Ok'
  //     );
  //     return false;
  //   }
  //   if(deleteAxleConfigArray){
  //   for (const axleConfig of deleteAxleConfigArray) {
  //     await this.deleteVehicleAxleConfiguartion(axleConfig.vehicleAxleConfigId,axleConfig.vehicleId);    
  //   }
  // }

  //   return this.backendService
  //     .updateDocumentNew('tyreMountUnmount', id, formData, activityObj)
  //     .then(() => {
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Tyre mount/unmount Updated');
  //       this.updateTyreLocation(deleteAxleConfigArray, 'Edit');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('updateTyreMountUnmount error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Tyre mount/unmount Update Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  // delete a tyreMountUnmount
  /**
   * Deletes a tyre mount/unmount
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  async deleteTyreMountUnmount(id: string, numberPlate: string) {
    console.log('deleteTyreMountUnmount', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'delete',
      title: `${numberPlate.toString()}'s Mounting/Unmounting Entry`,
      documentId: id,
    };
    const tyreMountAxleConfig = await this.getTyreMountUnmount(id);
    if (tyreMountAxleConfig) {
      if (Array.isArray(tyreMountAxleConfig['axleConfiguration'])) {
        for (const axleConfig of tyreMountAxleConfig['axleConfiguration']) {
          await this.deleteVehicleAxleConfiguartion(axleConfig.id, axleConfig.vehicleId);
        }
      } else {
        console.warn('deleteAxleConfigArray is not iterable. Expected an array.');
        // Handle the error, or set it to an empty array if needed

      }
      await this.updateTyreLocation(tyreMountAxleConfig['axleConfiguration'], 'delete', tyreMountAxleConfig['vehicleId']);
    }
    return this.backendService
      .deleteDocumentNew('tyreMountUnmount', id, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre mount/unmount  Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreMountUnmount error', error);
        this.toasterService.showToasterWithAction(
          'Tyre mount/unmount  Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteTyreMountUnmountWithFlag(id: string, formData: any, numberPlate: string, isOdometerMatch: boolean) {
    formData['status'] = 'Delete';
    console.log('deleteTyreMountUnmount', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'delete',
      title: `${numberPlate.toString()}'s Mounting/Unmounting Entry`,
      documentId: id,
    };

    const AID = localStorage.getItem('AID');
    const collectionPath = `accounts/${AID}/tyreMountUnmount`;
    const docSnapshot = await getDoc(doc(this.db, collectionPath, id));

    if (docSnapshot.exists()) {
      const dataWithId: any = {
        id: docSnapshot.id,
        ...docSnapshot.data(),
      };

      console.log("dataWithId", dataWithId);
      dataWithId['vehicleValue'] = dataWithId.vehcileId
      dataWithId['date'] = dataWithId.mountUnmountDate;

      if (isOdometerMatch) {
        await this.odometerService.updateVehicleMaster(dataWithId, 'delete', activityObj);
      }
    }

    const tyreMountAxleConfig = await this.getTyreMountUnmount(id);
    if (tyreMountAxleConfig) {
      if (Array.isArray(tyreMountAxleConfig['axleConfiguration'])) {
        for (const axleConfig of tyreMountAxleConfig['axleConfiguration']) {
          await this.deleteVehicleAxleConfiguartion(axleConfig.id, axleConfig.vehicleId);
        }
      } else {
        console.warn('deleteAxleConfigArray is not iterable. Expected an array.');
        // Handle the error, or set it to an empty array if needed

      }
      await this.updateTyreLocation(tyreMountAxleConfig['axleConfiguration'], 'delete', tyreMountAxleConfig['vehicleId']);
    }

    return this.backendService
      .updateDocumentNew('tyreMountUnmount', id, formData, activityObj)
      .then(() => {
        console.log('tyreMountUnmount success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Mount Unmount Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Mount Unmount error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Mount Unmount Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreMountUnmount(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any = [];
        scm.afterFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        scm.beforeFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
      })
      .catch(error => {
        return error;
      });
  }

  //create vehicleTreadPosition
  /**
   * Creates a new vehicleTreadPosition
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  createVehicleAxleConfiguartion(formData: vehicleAxleConfiguration) {
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'create',
      title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
    };
    // this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('vehicleAxleConfiguration', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        // console.log('vehicleAxleConfiguration success', documentReference);
        // this.toasterService.closeLoader();
        // this.toasterService.success('Vehicle Axle Configuartion Entry Created');
        return documentReference;
      })
      .catch(error => {
        console.error('creatVehicleTreadPosition error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Axle Configuration Creation Failed',
          'Ok'
        );
        return 'false';
      });
  }

  //get vehicleAxleConfiguartion
  /**
   * Gets the data for vehicle tread position
   * @returns Observable of documents
   * @example
   * getVehicleAxleConfiguartion().subscribe((document) => {
   * console.log('getVehicleAxleConfiguartion', document);
   * });
   *
   * */
  getAllVehicleAxleConfiguartion() {
    this.vehicleAxleConfiguartion$ = this.backendService.getCollection(
      'vehicleAxleConfiguration'
    );
    return this.vehicleAxleConfiguartion$;
  }

  // get single vehicleTreadPosition
  /**
   * Gets the data for a vehicle tread position
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getVhicleTreadPosition('1234567890').subscribe((document) => {
   *  console.log('getVhicleTreadPosition', document);
   * });
   * */
  getVehicleAxleConfiguration(id: string) {
    const queries = [where('vehicleId', '==', id)];
    this.filteredVehicleAxleConfiguartion$ = this.backendService.getCollection(
      'vehicleAxleConfiguration',
      queries
    );
    return this.filteredVehicleAxleConfiguartion$;
  }

  getAllVehicleAxleConfiguration() {
    this.filteredVehicleAxleConfiguartion$ = this.backendService.getCollection(
      'vehicleAxleConfiguration'     
    );
    return this.filteredVehicleAxleConfiguartion$;
  }


  //update vehicleTreadPosition
  /**
   * Updates a vehicle tread position
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateVehicleTreadPosition(formData).then((success) => {
   * console.log('updateVehicleTreadPosition', success);
   * });
   * */
  updateVehicleAxleConfiguartion(id: string, formData: vehicleAxleConfiguration) {
    console.log('update vehicleAxleConfiguration', formData);
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Mount Unmount',
      action: 'update',
      title: `${formData.vehicleId.toString()}'s Mounting/Unmounting Entry`,
      documentId: id,
    };
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocumentNew('vehicleAxleConfiguration', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Axle configuarion Updated');
        return true;
      })
      .catch(error => {
        console.error('vehicleAxleConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Axle Configuration Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a VehicleTreadPosition
  /**
   * Deletes a vehicle tread position
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteVehicleAxleConfiguartion(id: string, numberPlate: string) {
    console.log('delete vehicleAxleConfiguration', id);
    // this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Vehicle Axle Configuration',
      action: 'delete',
      title: `${numberPlate.toString()}'s Tread Position Entry`,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('vehicleAxleConfiguration', id, activityObj)
      .then(() => {
        // this.toasterService.closeLoader();
        // this.toasterService.success('Vehicle Axle Configuration Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteVehicleAxleConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Axle Configuration Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  // get filtered tyreEntry
  /**
   * Gets the data for tyreEntry based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  getFilteredTyreLocation(type?: string) {

    if (type && type === "Active") {
      const locationTypes = ['Warehouse']
      // const queries = [where('locationType', 'in', locationTypes), where('status', '==', 'Active')];
      const queries = [where('locationType', 'array-contains-any', locationTypes), where('status', '==', 'Active'), where('isSampleMode', 'in', ['both', this.backendService.isSampleMode.value.isSampleMode])];
      //const queries = [where('locationType','==', 'Warehouse' )];
      this.filteredTyreLocation$ = this.backendService.getCollection(
        'locationMaster',
        queries
      );
      return this.filteredTyreLocation$;
    }

    const locationTypes = ['Warehouse']
    const queries = [where('locationType', 'array-contains-any', locationTypes)];
    //const queries = [where('locationType','==', 'Warehouse' )];
    this.filteredTyreLocation$ = this.backendService.getCollection(
      'locationMaster',
      queries
    );
    return this.filteredTyreLocation$;
  }



  async updateTyreLocation(tyreMountUnmountData: any, action: any, vehicleId: any) {
    try {
      // Get the axle configuration and tyre entries
      const [axleConfig, tyreEntry] = await Promise.all([
        firstValueFrom(this.getVehicleAxleConfiguration(vehicleId)),
        firstValueFrom(this.tyreEntryService.getAllTyreEntry())
      ]);

      if (!tyreEntry) return;

      // Create a map of tyres with the latest action
      const latestTyreActions: { [key: string]: any } = {};
      if (axleConfig) {
        axleConfig.forEach((entry: any) => {
          const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
          const existingAction = latestTyreActions[entry.tyreId];
          if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
            latestTyreActions[entry.tyreId] = entry;  // Store the most recent action
          }
        });
      }

      // Process tyre actions based on the provided action type (Add/Edit)
      const processTyreActions = async (tyreDataList: any[]) => {
        for (const tyreData of tyreDataList) {
          const tyreId = tyreData.tyreId;
          const latestAction = latestTyreActions[tyreId];

          if (latestAction) {
            const tyreEntryData = tyreEntry.find(tyre => tyre['id'] === tyreId);
            if (tyreEntryData) {
              const updatedTyreEntry = { ...tyreEntryData };
              const isMounted = latestAction.status === 'mount' && latestAction.vehicleId === vehicleId;
              const isUnmounted = latestAction.status === 'unmount' && latestAction.vehicleId === vehicleId;

              if (isMounted) {
                updatedTyreEntry['locationType'] = 'vehicle';
                updatedTyreEntry['tyreLocation'] = latestAction.vehicleId;
                updatedTyreEntry['status'] = 'Mounted';
              } else if (isUnmounted) {
                updatedTyreEntry['locationType'] = 'warehouse';
                updatedTyreEntry['tyreLocation'] = latestAction.locationId;
                updatedTyreEntry['status'] = 'InStock';
              }

              // Update the tyre entry by ID
              await this.backendService.updateSpecificKey('tyreEntry', updatedTyreEntry['id'], updatedTyreEntry);

            }
          }
          // If no axle config found for this tyre, update to warehouse and InStock
          else if (action === 'Edit' || action === 'delete') {
            const tyreEntryData = tyreEntry.find(tyre => tyre['id'] === tyreId);
            if (tyreEntryData) {
              const updatedTyreEntry = { ...tyreEntryData };
              updatedTyreEntry['locationType'] = 'warehouse';
              updatedTyreEntry['tyreLocation'] = 'Warehouse';  // or the locationId if available
              updatedTyreEntry['status'] = 'InStock';

              // Update the tyre entry by ID
              await this.backendService.updateSpecificKey('tyreEntry', updatedTyreEntry['id'], updatedTyreEntry);
            }
          }
        }
      };

      // Add or Edit tyres based on action
      if (action === 'Add' || tyreMountUnmountData.axleConfiguration) {
        await processTyreActions(tyreMountUnmountData.axleConfiguration);
      } else if (action === 'Edit' || action === 'delete' && tyreMountUnmountData) {
        await processTyreActions(tyreMountUnmountData);
      }

    } catch (error) {
      console.error('updateTyreLocation error', error);
    }
  }



  // async updateTyreLocation(tyreMountUnmountData: any, action: any) {
  //       try {
  //           // Get the axle configuration as an observable
  //           const axleConfig$ = this.getVehicleAxleConfiguration(tyreMountUnmountData.vehicleId);

  //           // Resolve the axle configuration observable to get the data array
  //           const axleConfig = await firstValueFrom(axleConfig$); // Resolves the Observable

  //           // Get all tyre entries (this will be an observable)
  //           const tyreEntry$: Observable<any[]> = this.tyreEntryService.getAllTyreEntry();

  //           if (axleConfig && tyreEntry$) {
  //               // Wait for the observable to resolve and get all tyre entries
  //               const tyreEntry = await firstValueFrom(tyreEntry$); // Convert observable to a promise

  //               // Create a map of tyres with their latest status
  //               const latestTyreActions: { [key: string]: any } = {};

  //               // Iterate through the axleConfig and find the latest action for each tyre
  //               axleConfig.forEach((entry: any) => {
  //                   const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
  //                   const existingAction = latestTyreActions[entry.tyreId];

  //                   // If there's no action for the tyreId, or the current action is more recent
  //                   if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
  //                       latestTyreActions[entry.tyreId] = entry;// Store the most recent action
  //                   }
  //               });
  //          if(action==='Add' || tyreMountUnmountData.axleConfiguration){
  //               // Loop through the tyres in tyreMountUnmountData
  //               for (const tyreData of tyreMountUnmountData.axleConfiguration) {
  //                   const tyreId = tyreData.tyreId;
  //                   const latestAction = latestTyreActions[tyreId];

  //                   if (latestAction) {
  //                       // Find the tyre entry from the tyreEntry data
  //                       const tyreEntryData = tyreEntry.filter(tyre => tyre.id === tyreId);

  //                       if (tyreEntryData.length > 0) {
  //                           const updatedTyreEntry = { ...tyreEntryData[0] }; // Get the first matching tyre
  //                        console.log('tyreLatestStatus',latestAction)
  //                           // Update based on the latest action status
  //                           if (latestAction.status === 'mount' && latestAction.vehicleId===tyreMountUnmountData.vehicleId) {
  //                               updatedTyreEntry['locationType'] = 'vehicle';
  //                               updatedTyreEntry['tyreLocation'] = latestAction.vehicleId;
  //                               updatedTyreEntry['status'] = 'Mounted';
  //                           } else if (latestAction.status === 'unmount' && latestAction.vehicleId===tyreMountUnmountData.vehicleId) {
  //                               updatedTyreEntry['locationType'] = 'warehouse';
  //                               updatedTyreEntry['tyreLocation'] = latestAction.locationId;
  //                               updatedTyreEntry['status'] = 'InStock';
  //                           }

  //                           // Update the tyre entry by ID
  //                           await this.tyreEntryService.updateTyreEntry(updatedTyreEntry.id, updatedTyreEntry);
  //                       }
  //                   }
  //               }
  //             }
  //             else if(action==='Edit' && tyreMountUnmountData){
  //               for (const tyreData of tyreMountUnmountData) {
  //                 const tyreId = tyreData.tyreId;
  //                 const latestAction = latestTyreActions[tyreId];

  //                 if (latestAction) {
  //                     // Find the tyre entry from the tyreEntry data
  //                     const tyreEntryData = tyreEntry.filter(tyre => tyre.id === tyreId);

  //                     if (tyreEntryData.length > 0) {
  //                         const updatedTyreEntry = { ...tyreEntryData[0] }; // Get the first matching tyre
  //                      console.log('tyreLatestStatus',latestAction)
  //                         // Update based on the latest action status
  //                         if (latestAction.status === 'mount' && latestAction.vehicleId===tyreMountUnmountData.vehicleId) {
  //                             updatedTyreEntry['locationType'] = 'vehicle';
  //                             updatedTyreEntry['tyreLocation'] = latestAction.vehicleId;
  //                             updatedTyreEntry['status'] = 'Mounted';
  //                         } else if (latestAction.status === 'unmount' && latestAction.vehicleId===tyreMountUnmountData.vehicleId) {
  //                             updatedTyreEntry['locationType'] = 'warehouse';
  //                             updatedTyreEntry['tyreLocation'] = latestAction.locationId;
  //                             updatedTyreEntry['status'] = 'InStock';
  //                         }

  //                         // Update the tyre entry by ID
  //                         await this.tyreEntryService.updateTyreEntry(updatedTyreEntry.id, updatedTyreEntry);
  //                     }
  //                 }
  //             }
  //             }
  //           }
  //       } catch (error) {
  //           console.error('updateTyreLocation error', error);
  //       }
  //   }



  // Utility function to create a timestamp from seconds and nanoseconds
  createTimestamp(seconds: number, nanoseconds: number): number {
    return seconds * 1000 + nanoseconds / 1000000;  // Convert to milliseconds
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

}
