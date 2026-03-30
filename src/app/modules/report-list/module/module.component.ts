import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Observable, Subscription, firstValueFrom } from 'rxjs';
import { BackendService } from '../../../shared/services/backend.service';
import { AuthService } from '../../../shared/services/auth.service';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ReportsService } from '../../report/report.service';
import { where } from '@angular/fire/firestore';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';

@Component({
  selector: 'app-module',
  templateUrl: './module.component.html',
  styleUrls: ['./module.component.scss'],
})
export class ModuleComponent implements OnInit, OnDestroy {
  dataSub: Subscription;
  documents$: Observable<any[]>;
  data: any;
  collection: any;
  reportModuleName: any;
  loggedingUserId: any;
  routeChangeSubscription: Subscription;
  accessRoles: any = [];

  constructor(
    private backend: BackendService,
    private authService: AuthService,
    private router: Router,
    private cd: ChangeDetectorRef,
    private reportService: ReportsService,
    private rolesBasedAuthService: RolesBasedAuthService,
  ) {
    this.loggedingUserId = this.authService.userSubject.getValue()?.uid ?? '';

  }

  async ngOnInit() {
    await this.reportService.getLoggedingUserId()
    await this.reportService['getCompanyDetails']();
    const URL = this.router.url.split('-');
    console.log("URL", URL);
    console.log("this.reportService.loggedingUserId", this.reportService.loggedingUserId);
    // this.collection = URL.pop();
    this.reportModuleName = URL.pop();
    console.log("reportModuleName", this.reportModuleName);
    this.getTableData();

    this.routeChangeSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((list: any) => {
        const url = list.url.split('-');
        // this.collection = url.pop();  
        this.reportModuleName = url.pop();
        this.getTableData();
      });

    console.log("routeChangeSubscription", this.routeChangeSubscription);
  }
  ngOnDestroy() {
    // Unsubscribe to avoid memory leaks
    if (this.routeChangeSubscription) {
      this.routeChangeSubscription.unsubscribe();
    }
    if (this.dataSub) {
      this.dataSub.unsubscribe();
    }
  }

  async getTableData() {
    if (this.dataSub) this.dataSub?.unsubscribe();

    // this.dataSub = this.getData().subscribe((data: any) => {
    const data: any = await firstValueFrom(this.getData());
    const reportNames = [...new Set(data.map((item: any) => item.selectedModuleName))];
    await Promise.all(reportNames.map((page: any) => this.getAccessRoles(page)));
    this.data = data.filter(
      (res: any) =>
        //res.userId == this.authService.userSubject.getValue()?.uid 
        // && res.selectedCollection == this.collection && res.type == 'system'
        res.reportModuleName === this.reportModuleName
        && res.type === 'system'
        && this.accessRoles[res.selectedModuleName]?.some((rights: any) => rights.canView === true)

    )
      .map((item: any) => {
        const rights = this.accessRoles[item.selectedModuleName] || [];

        // If markAsFav is true, ensure it's only true if user is in specificLoggedingUser array
        const isFav = item.markAsFav === true &&
          Array.isArray(item.specificLoggedingUser) &&
          item.specificLoggedingUser.includes(this.loggedingUserId);
        return {
          ...item,
          rights,
          markAsFav: isFav  // update markAsFav accordingly
        };
      })
      // .map((item: any) => ({
      //   ...item,
      //   rights: this.accessRoles[item.selectedModuleName] || []
      // }))
      .sort((a: any, b: any) => {
        // Sort so items with markAsFav === true come first
        if (a.markAsFav === b.markAsFav) return 0;
        return a.markAsFav ? -1 : 1;
      });
    console.log('logggg', this.data);
    this.cd.markForCheck();
    // });
  }

  getData() {
    this.documents$ = this.backend.getCollection('systemReport');
    return this.documents$;
  }

  private onRouteChange(event: any) {
    const segments = event.url.split('/');
    // this.collection = segments.pop();
    this.reportModuleName = segments.pop();
    this.getTableData();
  }

  async getAccessRoles(pageName: any) {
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

      // data.map((res: any) => ({
      //   ...res,
      //   pageName

      // }));
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }
}
