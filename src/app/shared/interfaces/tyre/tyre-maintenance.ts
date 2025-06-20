export interface TyreMaintenance {
  beforeFix: any;
  afterFix: any;
  refId: any;
  id: string;
  tyreId: string;
  tyre?: string;
  maintenanceDate: any;
  maintenanceType: string;
  serviceProviderId: string | null;
  supplier?: string | null;
  maintenanceCost: number | null;
  notes: string | null;
  treadDepth: number | null;
  inflationPressure: number | null;
  before: string | null;
  after: string | null;
  beforeMaintenancePhoto: any | null;
  afterMaintenancePhoto: any | null;
  // beforeMaintenancePhoto: string | null;
  // afterMaintenancePhoto: string | null;
}
