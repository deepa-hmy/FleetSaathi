export interface TyreMountUnmount {
  id: string;
  vehicleId: string;
  tyreStatus: string;
  mileage: number;
  axleConfiguration: vehicleAxleConfiguration[];
  vehicle: string
  tyre: string
  // mountDate: string | number | Date;
  // unmountDate: string | number | Date;
  mountUnmountDate: string | number | Date;
  tyreId: string | null;
  treadPosition: string;
  technician: string;
  labourCost: number;
  notes: string;
}

// export interface vehicleTreadPosition {
//   id?: string;
//   vehicleNo: string;
//   tyreSN: string;
//   axle: string;
//   treadPosition: string;
//   status: string;
//   location: string;
// }

export interface vehicleAxleConfiguration {
  [x: string]: any;
  vehicleAxleConfigId?: string
  id?: string;
  vehicleId: string;
  tyreId: string;
  axle: string;
  treadPosition: string;
  status: string;
  locationId: string;
  unmountLocationType: string;
  unmountReason: string;

}


// export interface TyreUnmount {
//   id: string;
//   vehicle: string;
//   mileage: number;
//   axleConfiguration: string | null;
//   unmountDate: Date | null;
//   tyre: string;
//   treadDepth: number;
//   reasonForRetirement: string;
//   tyreLocation: string;
//   treadPosition: string;
//   technician: string;
//   labourCost: number;
//   notes: string;
// }
