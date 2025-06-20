import { DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { AuthService } from 'src/app/shared/services/auth.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'app-driver-incident-entry',
  templateUrl: './driver-incident-entry.component.html',
  styleUrls: ['./driver-incident-entry.component.scss']
})
export class DriverIncidentEntryComponent implements OnInit {
  accessRoles: RolesBasedAuthorization;
  initialTime = new FormControl('10:00');
  today = new Date();
  tempVehicleList: any = [];
  vehicleList: any = [];
  constructor(private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    public vehicleMasterService: VehicleRegisterService,
    public dialog: MatDialog,
    ){
  }
  public ngOnInit(): void {
    this.getAccessRoles();
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
    });
  }
  async getAccessRoles() {
    try {

      console.log('Checking role auth for user id: ' + this.authService.userSubject.getValue()?.uid );
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          ''
        );

        console.log('Access level: ' + data);
      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});
      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('error while fetching data' + error);
    }
  }
}
