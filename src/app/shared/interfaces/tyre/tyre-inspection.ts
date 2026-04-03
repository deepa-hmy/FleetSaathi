export interface TyreInspection {
  tyre?: string;
  serviceProvider?: string;
  cost?: number;
  id: string;
  inspectionType: string;
  tyreSN: string;
  brand: string;
  model: string;
  size: string;
  vehicle: string;
  make: string;
  year: string;
  inspectorName: string;
  inspectionDate: string | number | Date;
  tyrePosition: string;
  treadDepth: number | null;
  inflationPressure: number | null;
  wearPatterns: string;
  notes: string | null;
  tyrePhoto: string | null;
}
