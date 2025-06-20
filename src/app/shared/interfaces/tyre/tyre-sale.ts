export interface TyreSell {
  id: string;
  customerName: string;
  contactNumber: string;
  saleDate: string | number | Date;
  tyre: string;
  tyreId?: string;
  salePrice: string;
  saleCondition: string;
  notes: string;
}
