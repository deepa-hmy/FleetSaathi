export interface ColumnConfig {
  columnDef: string;
  header: string;
  cell: (element: any) => string | any;
  sortable: boolean;
  filterable: boolean;
  width: string;
}
