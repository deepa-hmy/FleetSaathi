export interface InspectionSchedule {
  vehicle: string;
  templateList: ScheduleItem[];
}

export interface ScheduleItem {
  template: any[];
  frequencyInTime?: number;
  frequencyInTimeType?: string;
  frequencyInKm?: number;
  lastPerformedDate?: Date;
  nextDueDate?: Date;
}
