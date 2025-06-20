
export interface TyreRotationScheduler {
    id: string,
    vehicle: string;
    rotationInterval: string;
    rotationIntervalPeriod: number;
    rotationIntervalPeriodType: string;
    status:string,
    lastRotationDate: string | number | Date ;
  }
  