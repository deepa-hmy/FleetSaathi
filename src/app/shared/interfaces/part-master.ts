export interface PartMaterialMaster {
  uom?: any;
  partName: string;
  partNo: string;
  status: string;
  manufacturerName: string;
  modelNo: string;
  description: string;
  uomId?: string;
  upc?: string;
  hsnCode?: string;
  gstPercentage?: number;
  stockMaintain: boolean;
  minStock?: number;
  warranty: boolean;
  warrantyType?: string;
  warrantyPeriod?: number;
  warrantyPeriodType?: string;
  // warrantyKms?: number;
  partImg: string;
}
