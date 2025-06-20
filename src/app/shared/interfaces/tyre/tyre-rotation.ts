import { vehicleAxleConfiguration } from "./tyre-mount-unmount";
export interface TyreRotation {
  id: string,
  vehicle: string;
  vehicleName: string;
  currentMileage: string;
  axleConfigBeforeRotation: vehicleAxleConfiguration[];
  rotationDate: string | number | Date;
  axleConfigAfterRotation: vehicleAxleConfiguration[];
  rotationDetails: RoationTreadPosition[];
  technician: string;
  labourCost: number;

  notes: string;
}

export interface RoationTreadPosition {
  tyreId: string;
  prevTreadPosition: string;
  postTreadPosition: string;
}
