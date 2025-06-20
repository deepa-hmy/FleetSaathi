export interface TyreScrap {
  id: string,
  scrapDate: string | number | Date;
  tyre: string;
  scrapReason: string;
  notes: string;
  tyreId?: string
}
