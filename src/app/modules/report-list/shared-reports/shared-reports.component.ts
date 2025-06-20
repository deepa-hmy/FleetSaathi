import { Component } from '@angular/core';
import { Observable, Subscription, firstValueFrom } from 'rxjs';
import { BackendService } from '../../../shared/services/backend.service';
import { AuthService } from '../../../shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { where } from '@angular/fire/firestore';

@Component({
  selector: 'app-shared-reports',
  templateUrl: './shared-reports.component.html',
  styleUrls: ['./shared-reports.component.scss']
})
export class SharedReportsComponent {
  dataSub: Subscription;
  customDocuments$: Observable<any[]>;
  systemDocuments$: Observable<any[]>;
  data: any;
  accessRoles:any=[];

  constructor(private backend: BackendService, private authService: AuthService,private rolesBasedAuthService: RolesBasedAuthService) {
    this.getTableData();
  }

  // getTableData() {
  //   if (this.dataSub) this.dataSub?.unsubscribe();
  //   this.dataSub = this.getData().subscribe((data: any) => {
  //     console.log(this.authService.userSubject.getValue()?.uid,data);
  //     this.data = data.filter((res:any)=>res?.selectedUser?.includes(this.authService.userSubject.getValue()?.uid) && res.userId == this.authService.userSubject.getValue()?.uid);
  //   });
  // }

  async getTableData() {
    if (this.dataSub) this.dataSub?.unsubscribe();
     // const data:any=await  firstValueFrom(this.getData());
     const data:any=await  this.getData();
      const reportNames=[...new Set(data.map((item:any)=>item.selectedModuleName))];
     await Promise.all(reportNames.map((page:any)=>this.getAccessRoles(page)));    
      this.data = data.filter(
        (res: any) =>
        res?.selectedUser?.includes(this.authService.userSubject.getValue()?.uid) 
        && res.userId == this.authService.userSubject.getValue()?.uid
        && this.accessRoles[res.selectedModuleName]?.some((rights:any)=>rights.canView===true) 
       
      ).map((item: any) => ({
        ...item,
        rights: this.accessRoles[item.selectedModuleName] || []
      }));    
  }

  async getAccessRoles(pageName:any) {
    if (this.accessRoles[pageName]) {
      return;
    }
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Report',
          pageName
        );

     
      if (data) {
        this.accessRoles[pageName] = data;
      
      }
      else {
        this.accessRoles[pageName] = [];
      }
     
     
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  // getData() {
  //   this.documents$ = this.backend.getCollection('customReport');
  //   return this.documents$;
  // }
  getData() {
   // console.log('sample mode',this.backend.isSampleMode.value.isSampleMode);
    const queries=[where('type','==','custom'),
    where('isSampleMode', '==',this.backend.isSampleMode.value.isSampleMode)];
    this.customDocuments$ = this.backend.getCollection('customReport',queries);
    this.systemDocuments$ = this.backend.getCollection('systemReport');
    return firstValueFrom(this.customDocuments$).then((customReportData: any) => {
      return firstValueFrom(this.systemDocuments$).then((systemReportData: any) => {
        customReportData = customReportData || [];
        systemReportData = systemReportData || [];
        return [...customReportData, ...systemReportData];
      });
    });

  }
}
