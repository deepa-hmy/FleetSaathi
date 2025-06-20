export interface RolesBasedAuthorization{
    isExpanded:boolean;
    isHeaderRow:boolean;
    roleId :string;
    featureName : string;
    featureId:string;
    featurePageId:string;
    page : string;
    all : boolean;
    canView : boolean;
    canAdd : boolean;
    canEdit : boolean;
    canDelete : boolean;
    canPrint : boolean;
    canExport : boolean;
    canShare : boolean;
    canUpload : boolean;

}

export interface RolesBasedAuthData{
    roleId :string; 
    featureId:string;
    featurePageId:string;
    page : string;
    all : boolean;
    canView : boolean;
    canAdd : boolean;
    canEdit : boolean;
    canDelete : boolean;
    canPrint : boolean;
    canExport : boolean;
    canShare :boolean;
    canUpload :boolean;

}

export interface RoleInfo {
    roleId: string;
    roleName: string;
}

export interface MasterFeatureModule {
   featurePageId: string;
   pageName: string;
   featureId:string;
}