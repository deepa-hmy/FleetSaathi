export interface ServiceItemMaster {
  serviceItemName: string;
  categoryName: any;
  itemName: string;
  categoryId: string;
  description: string;
  timeInterval: number;
  intervalType: string;
  kmInterval: number;
  priorityLevel?: any;
  reminderSetting?: any;
  status:string
}
