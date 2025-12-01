import { Timestamp } from "@angular/fire/firestore";

export interface TyreRetreadingOut {
  refId: any;
  id: string,
  retreadingOutDate: any;
  tyre?: string | number;
  tyreId: string;
  // treadDepth: string;
  vendorName?: string;
  retreadvendorId: string;
  sentBy: string;
  employeeName?: string;
  isRetreaded: boolean,
  // lifeAfterRetread: string;
  // retreadCost: string;
  notes: string;
}

export interface TyreRetreadingIn {
  estimatedLife: number;
  refId: any;
  id: string,
  retreadingInDate: any;
  tyre?: string | number;
  tyreId: string;
  treadDepth: string;
  // vendorName?: string;
  // retreadvendorId: string;
  // sentBy: string;
  // employeeName?: string;
  lifeAfterRetread: string;
  retreadCost: string;
  notes: string;
  projectedLife?: number;
}
export interface TyreRetreading {
  retreadingInDate?: string | number | Date;
  treadDepth?: string;
  // vendorName?: string;
  // retreadvendorId: string;
  // sentBy: string;
  // employeeName?: string;
  lifeAfterRetread?: string;
  retreadCost?: string;
  id: string,
  retreadingOutDate?: string | number | Date;
  tyre?: string | number;
  tyreId: string;
  // treadDepth: string;
  vendorName?: string;
  refId: any;
  retreadvendorId?: string;
  sentBy?: string;
  employeeName?: string;
  isRetreaded?: boolean,
  // lifeAfterRetread: string;
  // retreadCost: string;
  notes: string;
}


