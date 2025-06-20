import { Component } from '@angular/core';
import { Observable, Subscription, firstValueFrom } from 'rxjs';
import { BackendService } from '../../../shared/services/backend.service';
import { AuthService } from '../../../shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';

@Component({
  selector: 'app-favorite-reports',
  templateUrl: './favorite-reports.component.html',
  styleUrls: ['./favorite-reports.component.scss']
})
export class FavoriteReportsComponent {
  dataSub: Subscription;
  customDocuments$: Observable<any[]>;
  systemDocuments$: Observable<any[]>;
  accessRoles:any=[];
  data: any;

  constructor(private backend: BackendService, private authService:AuthService, private rolesBasedAuthService: RolesBasedAuthService) {
    this.getTableData();
  }

  // getTableData() {
  //   if (this.dataSub) this.dataSub?.unsubscribe();
  //   this.dataSub = this.getData().subscribe((data: any) => {
  //     //this.data = data.filter((res:any)=>res.markAsFav.includes(this.authService.userSubject.getValue()?.uid) && res.userId == this.authService.userSubject.getValue()?.uid);
  //     this.data = data.filter((res:any)=>res?.markAsFav===true && res?.selectedUser?.includes(this.authService.userSubject.getValue()?.uid));
   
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
        res?.markAsFav===true && res?.selectedUser?.includes(this.authService.userSubject.getValue()?.uid)
        && this.accessRoles[res.selectedModuleName]?.some((rights:any)=>rights.canView===true) 
       
      ).map((item: any) => ({
        ...item,
        rights: this.accessRoles[item.selectedModuleName] || []
      }));    
  }

  // getData() {
  //   this.documents$ = this.backend.getCollection('customReport');
  //   return this.documents$;
  // }

  getData() {   
    this.customDocuments$ = this.backend.getCollection('customReport',);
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
