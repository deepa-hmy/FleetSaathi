export interface InspectionItemMaster {
  itemName: string;
  status: string;
  category: string;
  description?: string;
  instruction?: string;
  onPassPhoto: boolean;
  onPassComment: boolean;
  onFailPhoto: boolean;
  onFailComment: boolean;
}
