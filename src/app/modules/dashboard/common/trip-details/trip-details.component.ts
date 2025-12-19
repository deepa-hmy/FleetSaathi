import {
  Component,
  ViewChild,
  Input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-trip-details',
  templateUrl: './trip-details.component.html',
  styleUrls: ['./trip-details.component.scss'],
})
export class TripDetailsComponent implements OnChanges {
  @Input() title: any;
  @Input() header: any;
  @Input() totalOngoingTripData: any;
  @Input() totalScheduledTripData: any;
  @Input() totalCompletedTripData: any;
  // displayedColumns: string[] = ['user', 'email', 'role', 'status'];
  displayedColumns: string[] = [];
  vehicleData: any = [];
  employeeData: any = [];
  dataSource = new MatTableDataSource<PeriodicElement>();

  @ViewChild(MatPaginator) paginator: MatPaginator;

  constructor(private vehicleRegisterService: VehicleRegisterService,
    private employeeMasterService: EmployeeMasterService,
    private backendService: BackendService,
  ) {
    this.backendService.getAllVehicleMasterOfLoggedInUser('Active').subscribe((data: any) => {
      this.vehicleData = data
      console.log("vehicleData", this.vehicleData);
    })
    this.employeeMasterService.getAllEmployeeMaster('Active').subscribe((data: any) => {
      this.employeeData = data
      console.log("employeeData", this.employeeData);
    })
  }

  /**
   * Called when any data-bound property of the component changes.
   * @param changes The map of changed input properties.
   */
 ngOnChanges(changes: SimpleChanges): void {

  // title
  if (changes['title']?.currentValue) {
    this.title = changes['title'].currentValue;
  }

  // header
  if (changes['header']?.currentValue) {
    this.header = changes['header'].currentValue;
    this.displayedColumns = this.header.map((el: any) => el.key);
    console.log('Displayed Columns:', this.displayedColumns);
  }

  // ✅ COMPLETED TRIPS
  if (
    changes['totalCompletedTripData'] &&
    this.title === 'Complete Trip Details'
  ) {
    console.log(
      'Completed Trip Data received:',
      changes['totalCompletedTripData'].currentValue
    );

    this.dataSource.data =
      changes['totalCompletedTripData'].currentValue || [];

    this.dataSource.paginator = this.paginator;
    this.paginator.length = this.dataSource.data.length;
  }

  // ✅ ONGOING TRIPS
  if (
    changes['totalOngoingTripData'] &&
    this.title === 'Ongoing Trip Details'
  ) {
    console.log(
      'Ongoing Trip Data received:',
      changes['totalOngoingTripData'].currentValue
    );

    this.dataSource.data =
      changes['totalOngoingTripData'].currentValue || [];

    this.dataSource.paginator = this.paginator;
    this.paginator.length = this.dataSource.data.length;
  }

  // ✅ SCHEDULED / UPCOMING TRIPS (if needed later)
  if (
    changes['totalScheduledTripData'] &&
    this.title === 'Upcoming Trip Details'
  ) {
    console.log(
      'Scheduled Trip Data received:',
      changes['totalScheduledTripData'].currentValue
    );

    this.dataSource.data =
      changes['totalScheduledTripData'].currentValue || [];

    this.dataSource.paginator = this.paginator;
    this.paginator.length = this.dataSource.data.length;

     // ✅ ADD THIS EXACTLY HERE
  setTimeout(() => {
    this.paginator.firstPage();
   });
  }
}


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
  }

  // truncateTitle(title: string, maxLength: number = 25) {
  //   return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  // }

  truncateTitle(title: string, maxLength: number = 25): string {
    if (!title) return '';

    const commaIndex = title.indexOf(',');
    if (commaIndex !== -1 && commaIndex < maxLength) {
      return title.substring(0, commaIndex) + '...';
    }

    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
  }



  getNameById(type: string, id: string) {
    if (type == 'driver') {
      let driverName = this.employeeData.find((el: any) => el.id == id)?.name
      return driverName;

    } else {
      let vehicleNumber = this.vehicleData.find((el: any) => el.id == id)?.numberPlate
      return vehicleNumber;
    }
  }





  active = true;
  inactive = true;
}

export interface PeriodicElement {
  email: string;
  role: any;
  user: any;
  status: any;
}

const ELEMENT_DATA: any[] = [
  {
    title: 'Family Trip',
    estStartDate: '2025-08-29 12:00:00',
    startDate: '2024-08-29 12:00:00',
    vehicleNo: 'KA-01-HB-1234',
    driver: 'John Doe',
    from: 'Bangalore',
    to: 'Chennai',
    estCost: '8000',
    estEarning: '12000',
    cost: '8000',
    earning: '12000',
  },
  {
    title: 'Buisness Meet',
    estStartDate: '2025-08-31 12:00:00',
    startDate: '2024-08-31 12:00:00',
    vehicleNo: 'KA-01-HB-5678',
    driver: 'Jane Doe',
    from: 'Delhi',
    to: 'Mumbai',
    estCost: '10000',
    estEarning: '15000',
    cost: '10000',
    earning: '15000',
  },
  {
    title: 'Project Meet',
    estStartDate: '2025-09-02 12:00:00',
    startDate: '2024-09-02 12:00:00',
    vehicleNo: 'KA-01-HB-9012',
    driver: 'Robert Downey Jr.',
    from: 'Hyderabad',
    to: 'Kolkata',
    estCost: '12000',
    estEarning: '18000',
    cost: '12000',
    earning: '18000',
  },
  {
    title: 'Function Party',
    estStartDate: '2025-09-05 12:00:00',
    startDate: '2024-09-05 12:00:00',
    vehicleNo: 'KA-01-HB-3456',
    driver: 'Chris Hemsworth',
    from: 'Pune',
    to: 'Ahmedabad',
    estCost: '15000',
    estEarning: '20000',
    cost: '15000',
    earning: '20000',
  },





];
