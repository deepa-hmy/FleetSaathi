import { ChangeDetectorRef, Component, EventEmitter, Input, Output, SimpleChanges } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreMountUnmountService } from '../../tyre-mount-unmount/tyre-mount-unmount.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';

@Component({
  selector: 'app-axle-configuration-rotation',
  templateUrl: './axle-configuration-rotation.component.html',
  styleUrls: ['./axle-configuration-rotation.component.scss'],
})
export class AxleConfigurationRotationComponent {
  @Input() draggedItem: any = [];
  @Input() vehicleInfo!: any;
  @Input() axleConfig!: any;
  @Input() mountingType: string;
  @Input() action: string;
  @Input() unmountSuccess = false;
  @Input() doEditTimeConfig = true;
  @Output() setTyreConfigDataEvent = new EventEmitter<any[]>();
  @Output() updateDraggedItem = new EventEmitter<string[]>();
  
  itemToRotate : any = [];

  axleConfigFound = true;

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
  configApplied = false;
  tyreMount = 'assets/img/tyre/mount.png';
  tyreUnmount = 'assets/img/tyre/unmount.png';
  tyreAxle = 'assets/img/tyre/tyre-axle.png';
  showEditTimeConfig = true;
  configuredAxleConfig:any;
  tyreEntry:any;

  constructor(
    public changeDetectorRefs: ChangeDetectorRef,
    private tyreMountUnmountService: TyreMountUnmountService,
    private vtmService:VehicleTypeMasterService,
    private tyreEntryService:TyreEntryService, 
  ) {
       this.vtmService.axleConfigurations$.subscribe((data:any) => {
        this.configuredAxleConfig = data;
        console.log(`axleConfiguration :`, this.configuredAxleConfig);
        this.tryApplyConfig();
      });
      this.tyreEntryService.getAllTyreEntry().subscribe(data => {
        this.tyreEntry = data as TyreEntry[];
      });

  }

  ngOnInit(): void {
    
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.action == 'edit' || this.action == 'view') {
      if (!!this.vehicleInfo) {
        this.changeConfig(this.vehicleInfo[1]?.axleConfiguration);
      }
      this.setEditTimeConfig(this.draggedItem);
    } else {
      if (!!this.vehicleInfo) {
        this.changeConfig(this.vehicleInfo[1]?.axleConfiguration);
      }
      if(!!this.draggedItem) {
        this.setEditTimeConfig(this.draggedItem);
      }
    }
  }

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
          id: '',
          splitPosition: []
        },
      ],
      axle: 'A1',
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
          id: '',
          splitPosition: []
        },
      ],
      axle: 'A1',
    },
  ];

  drop(
    event: DragEvent,
    item: any,
    mainItem: any,
    location: 'onLeft' | 'onRight'
  ) {
    const regexPattern: RegExp = /([A-Z]+\d+)([A-Z]+\d+)/;
    const matches: RegExpMatchArray | null = mainItem.tyres[0].position?.match(regexPattern);

    const SN = this.itemToRotate.tyres[0].tyreId;
    this.draggedItem.forEach((el: any) => {
      if (el.id == this.itemToRotate.tyres[0].id && el.tyreId === this.itemToRotate.tyres[0].tyreId && el.status === 'mount') {
        el.axle = mainItem.axle;
        el.treadPosition = !!matches ? matches![2] : mainItem.tyres[0].position;
        el.currentTime = this.convertToUnixTimestamp(new Date());
      } else if(item.status == 'mount'){
        if(el.id == mainItem.tyres[0].id && el.tyreId === mainItem.tyres[0].tyreId && el.status === 'mount') {
          el.axle = this.itemToRotate.axle;
          el.treadPosition = this.itemToRotate.tyres[0].position;
          el.currentTime = this.convertToUnixTimestamp(new Date());
        }
      }
    });

    if (this.itemToRotate.tyres[0].position.includes('L')) {
      this.LHSTyres.find(ele => ele.axle == this.itemToRotate.axle)!.tyres.find(x =>
        x.position ==  this.itemToRotate.tyres[0].position
      )!.status = 'unmount';
    } else {
      this.RHSTyres.find(ele => ele.axle == this.itemToRotate.axle)!.tyres.find(x =>
        x.position ==  this.itemToRotate.tyres[0].position
      )!.status = 'unmount';
    }
    this.setEditTimeConfig(this.draggedItem, true);
    const draggedItems = this.sortTyreDataByCurrentTime(this.draggedItem) as any;
    const id = draggedItems.find((el: any) => el.id == this.itemToRotate.tyres[0].id && el.tyreId === this.itemToRotate.tyres[0].tyreId && el.status === 'mount')?.id;
    const draggedItemIds = [id, mainItem.tyres[0].id]
    this.updateDraggedItem.emit(draggedItemIds);
  }

  setEditTimeConfig(draggedItems: any , isPostRotation?: boolean) {
    if(!!draggedItems && draggedItems.length>0) {
        draggedItems = this.sortTyreDataByCurrentTime(this.draggedItem);
        draggedItems?.forEach((el: vehicleAxleConfiguration) => {
          if (el.treadPosition.includes('L')) {
            console.log("LHSTyres" ,this.LHSTyres);
            if(!this.LHSTyres.find(ele => ele.axle == el.axle)) return;
             this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.status = el.status;
            this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.position = el.treadPosition;
            this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.tyreId = el.tyreId;
            this.LHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.id = (el.id as string);
          } else {
           if(!this.RHSTyres.find(ele => ele.axle == el.axle)) return;
            this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.status = el.status;
            this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.position = el.treadPosition;
            this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.tyreId = el.tyreId; 
           this.RHSTyres.find(ele => ele.axle == el.axle)!.tyres.find(x =>
              x.position.includes(el.treadPosition)
            )!.id = (el.id as string);
          }
        });
    }

    const RHS = this.RHSTyres
    .flatMap(axleData => 
        axleData.tyres
            .filter(tyre => tyre.status === "mount")
            .map(tyre => ({
                axle: axleData.axle,
                position: tyre.position,
                tyreId: tyre.tyreId,
                isPostRotation: isPostRotation
            }))
    );
    console.log(RHS,"RHS");

    const LHS = this.LHSTyres
    .flatMap(axleData => 
        axleData.tyres
            .filter(tyre => tyre.status === "mount")
            .map(tyre => ({
                axle: axleData.axle,
                position: tyre.position,
                tyreId: tyre.tyreId,
                isPostRotation: isPostRotation
            }))
    );

    console.log(LHS,"LHS");
    this.setTyreConfigDataEvent.emit([...RHS, ...LHS]);
  }

  sortTyreDataByCurrentTime(draggedItems: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
    draggedItems?.sort((a: any, b: any) => {
      const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
      const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
      return timeA - timeB;
    });
    return draggedItems;
  }

  convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
    const seconds = Math.floor(date.getTime() / 1000);
    const nanoseconds = date.getMilliseconds() * 1_000_000;
    return { seconds, nanoseconds };
  }

  changeConfig(event: any) {
    this.axleArray = [];
    this.axleArray = event?.split(/x/i) || event?.target?.value.split(/x/i);
    if (this.configuredAxleConfig.find((x: any) => x.value === event)) {
      this.axleConfigFound = true;
      if (this.axleArray[0] == '2') {
        this.setDefaultConfig();
        if (this.axleArray[1] == '4') {
          this.pushTyresForAxles(['A2'], [['L1']], [['R1']]);
        }
        if (this.axleArray[1] == '6' || this.axleArray[1] == '8') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2'],
            [['L2', 'L1']],
            [['R1', 'R2']]
          );
        }
        if (this.axleArray[1] == '8') {
          this.setOddTyresStyles(0, false);
          this.LHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L2',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: ['L2'] as any
          });
          this.RHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: ['R2'] as any
          });
        }
        this.totalAxles.length == 1 && this.totalAxles.push({ axle: 'A2' });
      } else if (this.axleArray[0] == '3') {
        this.setDefaultConfig();
        if (this.axleArray[1] == '6') {
          this.pushTyresForAxles(
            ['A2', 'A3'],
            [['L2'], ['L1']],
            [['R1'], ['R1']]
          );
        }
        if (this.axleArray[1] == '8') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3'],
            [['L1'], ['L2', 'L1']],
            [['R1'], ['R1', 'R2']]
          );
          this.setOddTyresStyles(1, true);
        }
        if (this.axleArray[1] == '10' || this.axleArray[1] == '12') {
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
        if (this.axleArray[1] == '12') {
          this.setOddTyresStyles(0, false);
          this.LHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: ['L1'] as any
          });
          this.RHSTyres[0].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: ['R2'] as any
          });
        }
        this.totalAxles.length == 1 &&
          this.totalAxles.push({ axle: 'A2' }, { axle: 'A3' });
      } else if (this.axleArray[0] == '4') {
        this.setDefaultConfig();
        if (this.axleArray[1] == '8') {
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
        if ( this.axleArray[1] == '14') {
          this.setOddTyresStyles(0, true);
          this.pushTyresForAxles(
            ['A2', 'A3', 'A4'],
            [['L2'], ['L2', 'L1'], ['L2', 'L1']],
            [['R1'], ['R1', 'R2'], ['R1', 'R2']]
          );
          this.setOddTyresStyles(1, true);
        }
        if (this.axleArray[1] == '14') {
          this.setOddTyresStyles(1, false);
          this.LHSTyres[1].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: ['L1'] as any
          });
          this.RHSTyres[1].tyres.push({
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'R2',
            oddTyres: false,
            tyreId: '',
            id: '',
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

  tryApplyConfig() {
    if (this.configApplied) return;
  
    // 🔥 support BOTH sources
    const config =
      this.vehicleInfo?.[1]?.axleConfiguration || this.axleConfig;
  
    if (!config || !this.configuredAxleConfig?.length) return;
  
    this.changeConfig(config);
  
    if (this.draggedItem?.length) {
      this.setEditTimeConfig(this.draggedItem);
    }
  
    this.changeDetectorRefs.detectChanges();
  
    this.configApplied = true;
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
  }

  splitPosition(position: string, axle: string): string[] {
    return position.split(axle);
  }

  pushTyresForAxles(axles: any[], LHTyres: any[], RHTyres: any[]) {
    axles.forEach((axle, index) => {
      this.LHSTyres.push({
        tyres: LHTyres[index].map((id: string) => ({
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: id,
          tyreId: '',
        })),
        axle,
      });
      this.RHSTyres.push({
        tyres: RHTyres[index].map((id: string) => ({
          status: 'unmount',
          //tyre:this.tyreUnmount,
          position: id,
          tyreId: '',
        })),
        axle,
      });
    });
  }

  setDefaultConfig() {
    (this.LHSTyres = [
      {
        tyres: [
          {
            status: 'unmount',
            //tyre:this.tyreUnmount,
            position: 'L1',
            oddTyres: false,
            tyreId: '',
            id: '',
            splitPosition: [] 
          },
        ],
        axle: 'A1',
      },
    ]),
      (this.RHSTyres = [
        {
          tyres: [
            {
              status: 'unmount',
              //tyre:this.tyreUnmount,
              position: 'R1',
              oddTyres: false,
              tyreId: '',
              id: '',
              splitPosition: [] 
            },
          ],
          axle: 'A1',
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

  onDragStart(event: DragEvent, item: any, location: 'onLeft' | 'onRight') { 
    this.itemToRotate = item;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  removeRow(row: any) {}

  getValueById(tyre:any){
    let  value=""
     if(tyre.status==='mount' && this.tyreEntry){   
      value = this.tyreEntry.find((x: any) => x.id === tyre.tyreId )?.tyreId as string;
     }
    return value
    
   }
}
