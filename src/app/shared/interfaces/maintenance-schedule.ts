import { Timestamp } from '@angular/fire/firestore';

export interface MaintenanceSchedule {
  id: string;
  itemName: string;
  lastPerformedDate: Timestamp | Date;
  lastPerformedKms: number;
  frequencyInTime: string;
  frequencyInKms: string;
  nextDueDate: Timestamp | Date;
  nextDueKms: number;
  reminderSetting: string;
  priorityLevel: string;
  selectedVehicle: string
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface MaintenanceScheduleList {
  selectedVehicle: string;
  empList: string;
  selectedItems: MaintenanceSchedule[];
  status: string
}
