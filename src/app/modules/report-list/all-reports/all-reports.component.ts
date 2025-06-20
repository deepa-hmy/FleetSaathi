import { Component } from '@angular/core';
import { Observable, Subscription, firstValueFrom, forkJoin, map, tap } from 'rxjs';
import { BackendService } from '../../../shared/services/backend.service';
import { AuthService } from '../../../shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { where } from '@angular/fire/firestore';

@Component({
  selector: 'app-all-reports',
  templateUrl: './all-reports.component.html',
  styleUrls: ['./all-reports.component.scss'],
})
export class AllReportsComponent {
  dataSub: Subscription;
  customDocuments$: Observable<any[]>;
  systemDocuments$: Observable<any[]>;
  data: any;
  accessRoles:any=[];

  constructor(private backend : BackendService, private authService:AuthService, private rolesBasedAuthService: RolesBasedAuthService,) {
    this.getTableData();
  }

  // getTableData() {
  //   if (this.dataSub) this.dataSub?.unsubscribe();
  //   this.dataSub = this.getData().subscribe((data: any) => {
  //     this.data = data.filter((res: any) => (res.userId == this.authService.userSubject.getValue()?.uid || 
  //     res.type == 'system'));
  //     //  && res.isSampleMode===this.backend.isSampleMode)));
  //   });
  // }


  async getTableData() {
    if (this.dataSub) this.dataSub?.unsubscribe();
      const data:any=await  this.getData();   

      const reportNames=[...new Set(data.map((item:any)=>item.selectedModuleName))];
     await Promise.all(reportNames.map((page:any)=>this.getAccessRoles(page)));    
      this.data = data.filter(
        (res: any) =>
        res.userId == this.authService.userSubject.getValue()?.uid || 
        res.type == 'system'
        && this.accessRoles[res.selectedModuleName]?.some((rights:any)=>rights.canView===true) 
       
      ).map((item: any) => ({
        ...item,
        rights: this.accessRoles[item.selectedModuleName] || []
      }));  
      console.log("this.data",this.data);
        
  }

  getData() {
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

      // const flattenedArray = data.reduce((result: any, currentObject: any) => {
      //   return { ...result, ...currentObject };
      // }, {});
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
}
