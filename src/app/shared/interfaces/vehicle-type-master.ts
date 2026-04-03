export interface VehicleTypeMaster {
  emissionStandard?: any;
  transmissionType?: any;
  fuelType?: any;
  engineType?: any;
  categoryId: string;
  category?: string;
  makeId: string;
  make?: string;
  modelId: string;
  model?: string;
  description?: string;
  bodyTypeId: string;
  engineTypeId?: string;
  fuelTypeId: string;
  fuelCapacity?: number;
  transmissionTypeId: string;
  average?: number;
  emissionStandardId?: string;
  seatingCapacity?: number;
  loadingCapacity?: number | null;
  loadingCapacityUnit?: string;
  length?: number;
  lengthUnit?: string;
  width?: number;
  widthUnit?: string;
  height?: number;
  heightUnit?: string;
  axleConfiguration: string;
  driverAxle?: Array<''>;
  tyreSize?: any;
  spareCount?: number;
  status: string | "Active",
}
