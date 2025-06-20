import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { combineLatest } from 'rxjs';

import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { MatDialog } from '@angular/material/dialog';
import { MasterFeatureModule, RoleInfo, RolesBasedAuthData, RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { MatTableDataSource } from '@angular/material/table';
import { RoleService } from 'src/app/shared/components/Master/role.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { SubscriptionPackageService } from 'src/app/shared/services/subscription-package.service';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { traceUntilFirst } from '@angular/fire/performance';
import { ToasterService } from 'src/app/shared/services/toaster.service';


@Component({
  selector: 'app-role-based-authorization',
  templateUrl: './role-based-authorization.component.html',
  styleUrls: ['./role-based-authorization.component.scss']
})
export class RoleBasedAuthorizationComponent  implements OnInit {
 
  subscription:any;
  roleDropDown: RoleInfo[]= [];
  selectedRole: RoleInfo;
  roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(); 
  rolebasedAuthData: RolesBasedAuthorization[] = []; 
  visibleModule:any;
  masterFeatures:any;
  masterModule:MasterFeatureModule[]=[];
  moduleHeaderData:any;
  finalDt:any;
  allAdd: boolean = false;
  allEdit: boolean = false;
  allDelete: boolean = false;
  allView: boolean = false;
  allPrint: boolean = false;
  allExport: boolean = false;
  allShare: boolean = false;
  allUpload: boolean =false;
  allAuth: boolean = false;
  authData: RolesBasedAuthData | undefined = undefined;
  authsaveData:any;
  authDataByRoles:any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;


  displayedColumns: string[] = [
   'isExpanded',
   'Name',
   'all', 
   'canAdd',
   'canEdit',
   'canDelete',
   'canView',
   'canPrint',
   'canExport',
   'canShare',
   'canUpload'   
  ];

  // 'pageName', 

constructor(
  public roleMaster:RoleService,
  public roleBasedAuth:RolesBasedAuthService,
  public dialog: MatDialog,
  public subscriptionPackageService:SubscriptionPackageService,
  private toasterService :ToasterService,
  private readonly scrollStrategyOptions: ScrollStrategyOptions,
  private cd: ChangeDetectorRef){
    this.subscription = combineLatest({ 
      masterModule:this.roleBasedAuth.getMasterFeature(),  
      roles: this.roleMaster.getAllRolesMaster() ,          
    }).subscribe(({  roles,masterModule }) => {
      const n:any=[];
      n.push({roleId:'',roleName:''});      
          this.roleDropDown = roles.map((x): RoleInfo => {
        return {        
          roleId: x['id'],
          roleName: x['roleName']
        }
      }); 
    this.roleDropDown=[...n,...this.roleDropDown]
    this.masterFeatures=masterModule;
    });

}
  ngOnInit() {
    this.roleBasedAuthDataSource.paginator = this.paginator;
    this.roleBasedAuthDataSource.sort = this.sort;

    const detailObj:any=[];
    const moduledata:any=[]; 
   
console.log(this.roleDropDown);
    this.subscriptionPackageService.getMasterFeaturesWithPagesData().then(res=>{
      //console.log('VisibleModelsPage',res); 
          if(res !=false){
            
            for(const  Data of  res){            
  const featureName= (this.masterFeatures.filter(
        (x: any) =>
          x.id.includes(Data["featureId"])             
        )).map((item:any)=>{
      return item.featureName     
     }); 
     detailObj.push({
                    featureId:Data["featureId"].toString(),
                    Name:Data["pageName"].toString(),
                    featureName:featureName.toString(),  
                    featurePageId:Data['id'].toString(),
                     isHeaderRow: false,
                     isExpanded: false,
                     showData:false,
                     all:false,
                     canAdd:false,
                     canEdit:false,
                     canView:false,
                     canDelete:false,
                     canPrint:false,
                     canExport:false,
                     canShare:false,
                     canUpload:false
                });

             
               
                moduledata.push({
                 featureId:Data["featureId"].toString(),                              
                 Name:featureName.toString(),
                 featureName:featureName.toString(),                  
                 featurePageId:'',              
                 isHeaderRow: false,
                 isExpanded: false,
                 showData:true,
                 all:false,
                 canAdd:false,
                 canEdit:false,
                 canView:false,
                 canDelete:false,
                 canPrint:false,
                 canExport:false,
                 canShare:false,
                 canUpload:false
            });
                const key = 'featureId';
              
                this.moduleHeaderData  = [...new Map(moduledata.map((item:any) =>
                  [item[key], item])).values()];
              
              


            }
          }

  const data=[];
  data.push({
    featureId:'all',                              
    Name:'', 
    featureName:'',               
    featurePageId:'',              
    isHeaderRow: true,
    isExpanded: false,
    showData:true
});
if(this.moduleHeaderData ===undefined|| this.moduleHeaderData ==="" ) { 
  this.moduleHeaderData=[...data]    
}
else{
  this.moduleHeaderData=[...data,...this.moduleHeaderData]   
}  
  this.roleBasedAuthDataSource.data=this.moduleHeaderData; 
  for (const MID of  this.moduleHeaderData) {
   const pagedata =  detailObj.filter((x:any) => x.featureId===MID.featureId)
   const moduleheader=this.moduleHeaderData.filter((x:any) => x.featureId===MID.featureId)
   if(this.visibleModule ===undefined|| this.visibleModule ==="" ) { 
  this.visibleModule=[...moduleheader,...pagedata];
   }
   else{
    this.visibleModule=[...this.visibleModule,...moduleheader,...pagedata];
   }
  }
  console.log('data',this.visibleModule);
    }); 
//on page load select first role and assigned authorization
    this.selectedRole = this.roleDropDown[0];
    this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));

    //this.cd.detectChanges();
    //this.OnSelectRoleGetAuth();
  }


  OnSelectRoleGetAuth(){
    console.log('Role',this.selectedRole);
    let  roleId:any='' ,roleName:any='';
  if(this.selectedRole!=undefined  ){
    roleId= this.selectedRole.roleId;
roleName=this.selectedRole.roleName;
  }
    if(this.selectedRole!=undefined ){
      //if(roleId !='' && roleName!=''){
    this.roleBasedAuth.getRoleBasedAuthByRoleID(this.selectedRole.roleId).subscribe((res:any)=>{  
    //console.log(res);
    if(res){
    this.authDataByRoles=res;
    this.updateGrid(this.selectedRole.roleId);
   
         }
      else
    {
    this.authDataByRoles=null;
    this.updateGrid(this.selectedRole.roleId);
    }
    

    }); 
   
    //}
  
   }
  
  }

  updateGrid(roleId:string){
    if(this.authDataByRoles.length>0 && roleId!=''){
    this.authDataByRoles.forEach((y:any)=>{ 
    this.visibleModule.filter((x:any) => x.featureId == y.featureId && x.featurePageId ==y.featurePageId).forEach((x:any) => {
      x.roleBaseAuthId=y.id,
      x.roleId=y.roleId,
      x.all=y.all,  
     x.canAdd=y.canAdd,
    x.canEdit=y.canEdit,
    x.canDelete=y.canDelete,
    x.canView=y.canView,
    x.canPrint=y.canPrint,
    x.canExport=y.canExport,
    x.canShare=y.canShare,
    x.canUpload=y.canUpload
        });
     
    }
    ) 
   this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));
  //  console.log(this.roleBasedAuthDataSource.data);
  }
  else if(roleId=='')
  {
    this.visibleModule.filter((x:any) => x.featureId  ).forEach((x:any) => {    
      delete x['roleBaseAuthId'];
          x.all=false,   
         x.canAdd=false,
         x.canEdit=false,
         x.canDelete=false,
         x.canView=false,
         x.canPrint=false,
         x.canExport=false,
         x.canShare=false,
         x.canUpload=false
             });
             this.allAdd =false;
             this.allView =false; 
             this.allEdit =false ;
             this.allDelete=false;
             this.allPrint=false;
             this.allExport=false;
             this.allShare=false;
             this.allUpload=false;
             this.allAuth=false;
        
       this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));
      //  console.log(this.roleBasedAuthDataSource.data);
           
  }
  else{
   
     this.visibleModule.filter((x:any) => x.featureId  ).forEach((x:any) => {    
  delete x['roleBaseAuthId'];
      x.all=false,   
     x.canAdd=false,
     x.canEdit=false,
     x.canDelete=false,
     x.canView=false,
     x.canPrint=false,
     x.canExport=false,
     x.canShare=false,
     x.canUpload=false
         });
         this.allAdd =false;
         this.allView =false; 
         this.allEdit =false ;
         this.allDelete=false;
         this.allPrint=false;
         this.allExport=false;
         this.allShare=false;
         this.allUpload=false;
         this.allAuth=false;
    
   this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));
  //  console.log(this.roleBasedAuthDataSource.data);
        }
  }  


drop(event: CdkDragDrop<string[]>) {
  moveItemInArray(
    this.displayedColumns,
    event.previousIndex,
    event.currentIndex
  );
}
setRoleBasedAuthForChild(row: RolesBasedAuthorization,authType:string,  isChecked: boolean = true){

if(row.featurePageId!=''){
  this.visibleModule.filter((x:any) => x.featurePageId == row.featurePageId).forEach((data:any) => {
  this.setAuth(data, authType, isChecked);
  if (authType == "canAdd") {
    data.canAdd = isChecked;
  }
  if (authType == "canView") {
    data.canView = isChecked;
  }
  if (authType == "canDelete") {
    data.canDelete = isChecked;
  }
  if (authType == "canEdit") {
    data.canEdit = isChecked;
  }
  if (authType == "canExport") {
    data.canExport = isChecked;
  }
  if (authType == "canPrint") {
    data.canPrint = isChecked;
  }
  if (authType == "canShare") {
    data.canShare = isChecked;
  }
  if(authType=="canUpload"){
    data.canUpload =  isChecked;
  }
  });
  this.setAuth(row, authType, isChecked);
}else
{
  this.visibleModule.filter((x:any) => x.featureId == row.featureId).forEach((data:any) => {
    this.setAuth(data, authType, isChecked);
    if (authType == "canAdd") {
      data.canAdd = isChecked;
    }
    if (authType == "canView") {
      data.canView = isChecked;
    }
    if (authType == "canDelete") {
      data.canDelete = isChecked;
    }
    if (authType == "canEdit") {
      data.canEdit = isChecked;
    }
    if (authType == "canExport") {
      data.canExport = isChecked;
    }
    if (authType == "canPrint") {
      data.canPrint = isChecked;
    }
    if (authType == "canShare") {
      data.canShare = isChecked;
    } 
    if(authType=="canUpload"){
      data.canUpload=isChecked;
    }  
  });
  this.setAuth(row, authType, isChecked);
}


}
setAuth(row: RolesBasedAuthorization,authType:string,  isChecked: boolean = true) {
 if(authType=="all"){
   row.all=isChecked;
   row.canAdd = isChecked;
   row.canEdit = isChecked;
   row.canView = isChecked;
   row.canDelete = isChecked;
   row.canPrint = isChecked;
   row.canShare = isChecked;
   row.canExport = isChecked;
   row.canUpload = isChecked;
 }
  if (authType == "canAdd") {
    row.canAdd = isChecked;
  }
  if (authType == "canView") {
    row.canView = isChecked;
  }
  if (authType == "canDelete") {
    row.canDelete = isChecked;
  }
  if (authType == "canEdit") {
    row.canEdit = isChecked;
  }
  if (authType == "canExport") {
    row.canExport = isChecked;
  }
  if (authType == "canPrint") {
    row.canPrint = isChecked;
  }
  if (authType == "canShare") {
    row.canShare = isChecked;
  }
  if (authType == "canUpload") {
    row.canUpload = isChecked;
  }
  if(row.canAdd!=true || row.canEdit!=true || row.canDelete!=true || row.canView!=true||row.canPrint!=true || row.canExport!=true|| row.canShare !=true || row.canUpload!=true){
    row.all=false;
    this.allAuth =false;
   
  }
  if(row.canAdd!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canAdd=false;
     x.all=false;
     this.allAdd = false;
    
    });
  }
  if(row.canEdit!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canEdit=false;
     x.all=false;
     this.allEdit = false;
    
    });
  }
  if(row.canView!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canView=false;
     this.allView = false;
     
    });
  }
  if(row.canDelete!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canDelete=false;
     x.all=false;
     this.allDelete = false;
    
    });
  }
  if(row.canPrint!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canPrint = false;
     x.all=false;
     this.allPrint = false;
    
    });
  }
  if(row.canExport!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canExport = false;
     x.all=false;
     this.allExport = false;
    
    });
  }
  if(row.canShare!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canShare = false;
     x.all=false;
     this.allShare = false;
    });
  }

  if(row.canUpload!=true){
    this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId ==="").forEach((x:any) => {
     x.canUpload = false;
     x.all=false;
     this.allUpload = false;
    });
  }
 


  
  // console.log(this.visibleModule);

  
}


setRoleBasedAuthForAll(row:RolesBasedAuthorization, authType:string,isChecked:boolean) {

 let auth :any;
 if(authType ==="allAdd"){
  auth="canAdd";
  this.allAdd = isChecked;
 }else if(authType ==="allEdit"){
  auth="canEdit";
  this.allEdit = isChecked;
 }
 else if(authType ==="allView"){
  auth="canView";
  this.allView = isChecked;
 }
 else if(authType ==="allDelete"){
  auth="canDelete";
  this.allDelete = isChecked;
 }
 else if(authType ==="allPrint"){
  auth="canPrint";
  this.allPrint = isChecked;
 }
 else if(authType ==="allExport"){
  auth="canExport";
  this.allExport = isChecked;
 }
 else if(authType ==="allShare"){
  auth="canShare";
  this.allShare = isChecked;
 }
 else if(authType ==="allUpload"){
  auth="canUpload";
  this.allUpload = isChecked;
 }
 else if (authType==="allAuth"){
  auth="all";
  this.allAuth =isChecked;
  this.allAdd = isChecked;
  this.allView = isChecked;
  this.allEdit = isChecked;
  this.allDelete = isChecked;
  this.allPrint = isChecked;
  this.allExport = isChecked;
  this.allShare = isChecked;
  this.allUpload = isChecked;
 }
 if( this.allAdd !=true ||  this.allView!=true || this.allEdit !=true || this.allDelete!=true||this.allPrint!=true || this.allExport!=true|| this.allShare !=true || this.allUpload!=true){
  this.allAuth=false;
}
  this.visibleModule.forEach((x:any) => {
    this.setAuth(x, auth, isChecked);
    if (authType == "canAdd") {
      x.canAdd = isChecked;
    }
    if (authType == "canView") {
      x.canView = isChecked;
    }
    if (authType == "canDelete") {
      x.canDelete = isChecked;
    }
    if (authType == "canEdit") {
      x.canEdit = isChecked;
    }
    if (authType == "canExport") {
      x.canExport = isChecked;
    }
    if (authType == "canPrint") {
      x.canPrint = isChecked;
    }
    if (authType == "canShare") {
      x.canShare = isChecked;
    }
    if (authType == "canUpload") {
      x.canUpload = isChecked;
    }

  });

  
}

toggleChildren(row:RolesBasedAuthorization){

  console.log(row.isExpanded);
  if (row.isExpanded) {
   row.isExpanded = false;
  } else {
    row.isExpanded = true;
 
  }
  

  this.visibleModule.filter((x:any) => x.featureId == row.featureId && x.featurePageId !="").forEach((x:any) => {
    x.showData = row.isExpanded;
  });

 this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));
//  console.log(this.roleBasedAuthDataSource.data);
}


updateRoleBasedAuth(){
  const auth:any=[];
  this.authsaveData=null;
  let  roleId:any='' ,roleName:any='';
  if(this.selectedRole!=undefined  ){
    roleId= this.selectedRole.roleId;
    roleName=this.selectedRole.roleName;
  }
  
  if(this.selectedRole!=undefined && roleId !=''){
//  console.log('onupdate',this.visibleModule)
   this.visibleModule.filter((data :any)=> data.featureId !='all').forEach((data:any) => {
   
//if((data.caAdd===true||data.canEdit===true||data.canDelete===true||data.CanPrint===true||data.canView===true||data.canExport===true||data.canShare===true)){ 

  if(data.roleBaseAuthId!=undefined){
  auth.push({ 
    roleBaseAuthId:data.roleBaseAuthId,   
    roleId: this.selectedRole.roleId,
    featureId: data.featureId,
    featurePageId: data.featurePageId, 
    featureName:data.featureName,    
    page: data.Name,
    all:data.all,
    canAdd: data.canAdd,
    canEdit: data.canEdit,
    canDelete: data.canDelete,
    canView: data.canView,
    canShare: data.canShare,
    canExport: data.canExport,
    canPrint: data.canPrint,
    canUpload:data.canUpload
    
  })
}
else
{
  auth.push({ 
      
    roleId: this.selectedRole.roleId,
    featureId: data.featureId,
    featurePageId: data.featurePageId,     
    page: data.Name,
    all:data.all,
    canAdd: data.canAdd,
    canEdit: data.canEdit,
    canDelete: data.canDelete,
    canView: data.canView,
    canShare: data.canShare,
    canExport: data.canExport,
    canPrint: data.canPrint,
    canUpload: data.canUpload
    
  }) 
}
   this.authsaveData=auth;
   
  });
    if(this.authsaveData!=undefined){
     this.roleBasedAuth.createRolesBasedAuthorization(this.authsaveData,this.selectedRole.roleName ).then(res=>{
     //this.OnSelectRoleGetAuth();
     this.clearField();
     });    
     }
   
     //this.OnSelectRoleGetAuth();
    }
    else{
        this.toasterService.showToasterWithAction(
    'Please Select Role',
    'Ok'
  );

  this.clearField();
    }




 
  
}

clearField(){


  this.visibleModule.filter((x:any) => x.featureId  ).forEach((x:any) => {    
    delete x['roleBaseAuthId'];
        x.all=false,   
       x.canAdd=false,
       x.canEdit=false,
       x.canDelete=false,
       x.canView=false,
       x.canPrint=false,
       x.canExport=false,
       x.canShare=false,
       x.canUpload=false
           });
           this.allAdd =false;
           this.allView =false; 
           this.allEdit =false ;
           this.allDelete=false;
           this.allPrint=false;
           this.allExport=false;
           this.allShare=false;
           this.allAuth=false;
           this.allUpload=false;
      
     this.roleBasedAuthDataSource = new MatTableDataSource<RolesBasedAuthorization>(this.visibleModule.filter((x:any) => x.showData===true));
    //  console.log(this.roleBasedAuthDataSource.data);
    this.selectedRole = this.roleDropDown[0];
    this.authDataByRoles=null;
   this.updateGrid('');
   
}




}
