import { NonNullableFormBuilder } from "@angular/forms";



export interface OpeningStock{  
    LocationID :string;
    PartMaterialList :PartMaterialList[];
}

export interface PartMaterialList {
    partId: string;   
    //partMaterialName: string;   
    openingQty?: number;
    openingRate?: number;
    cost?: number;
    readonly TotalReceivedQty?: number;
    readonly TotalIssueQty?: number;
    readonly ClosingQty?: number;

  }







