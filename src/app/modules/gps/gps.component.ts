import { Component, ElementRef, ViewChild, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subscription, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { LocationService } from 'src/app/shared/services/location.service';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as XLSX from 'xlsx';
import { GpsService } from './gps.service';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-gps',
  templateUrl: './gps.component.html',
  styleUrls: ['./gps.component.scss'],
})
export class GPSComponent {
  apiLoaded: Observable<boolean>;
  center: google.maps.LatLngLiteral = {
    lat: 0,
    lng: 0,
  };
  currentLocation: google.maps.LatLngLiteral | null = null; // Holds current location marker position
  zoom = 5;
  display: google.maps.LatLngLiteral;
  markerOptions: google.maps.MarkerOptions = {
    draggable: false,
    label: {
      text: '\ue530', // codepoint from https://fonts.google.com/icons
      fontFamily: 'Material Icons',
      color: '#ffffff',
      fontSize: '18px',
    },
    title: 'User Location',
  };
  markerPositions: google.maps.LatLngLiteral[] = [];
  currentMarkerOptions: google.maps.MarkerOptions = { draggable: false, label: 'You are here' }; // Current 
  drivers: any = [];
  ongoingTrip: any = [];
  originalTripData: any = [];
  moveMap(event: google.maps.MapMouseEvent) {
    if (event.latLng) {
      this.center = event.latLng.toJSON();
    }
  }

  // move(event: google.maps.MapMouseEvent) {
  //   if (event.latLng) {
  //     this.display = event.latLng.toJSON();
  //   }
  // }

  moveTo(lat: number, lng: number) {
    this.zoom = 15;
    this.center = { lat: lat, lng: lng };
  }

  addMarker(event: google.maps.MapMouseEvent) {
    if (event.latLng) {
      const newMarker = {
        lat: event.latLng.lat(),
        lng: event.latLng.lng()
      };
      this.markerPositions.push(newMarker);
    }
  }

  move(event: google.maps.MapMouseEvent) {
    if (event.latLng) {
      this.display = {
        lat: event.latLng.lat(),
        lng: event.latLng.lng()
      };
    }
  }

  dataSub: Subscription;

  originalData: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  tripdataSource = new MatTableDataSource<any>([]);

  //list of all columns based on DocumentRenewal interface
  allColumns: string[] = [
    'userId',
    'userName',
    'lat',
    'lng',
    'timestamp',
    'action',
  ];

  //set table columns
  // defaultColumns: string[] = ['userName', 'lat', 'lng', 'timestamp', 'action'];
  defaultColumns: string[] = ['fullName', 'email', 'latitude', 'longitude', 'address', 'action'];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'fullName',
      header: 'Name',
      cell: (element: any) => `${element.fullName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'email',
      header: 'Email',
      cell: (element: any) => `${element.email}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'latitude',
      header: 'Latitude',
      cell: (element: any) => `${element.latitude}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'longitude',
      header: 'Longitude',
      cell: (element: any) => `${element.longitude}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'address',
      header: 'Address',
      cell: (element: any) => `${element.address}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

// Trip Column Configs
  tripcolumnConfigs: ColumnConfig[] = [

  ]

  //set table columns
  displayedColumns: string[] = [];
  displayedColumnsTrip: string[] = [];

  // filters: { [column: string]: string } = {};
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  selectedVehicle = null;

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  @ViewChild('addresstext', { static: false }) addresstext!: ElementRef;

  userLatitude: number | undefined;
  userLongitude: number | undefined;
  intervalId: any;
  locationHistory: any = [];
  selectedRole: string = 'driver';



  constructor(httpClient: HttpClient, public locationService: LocationService, private ngZone: NgZone, private gpsService: GpsService, private authService: AuthService) {
    // If you're using the `<map-heatmap-layer>` directive, you also have to include the `visualization` library
    // when loading the Google Maps API. To do so, you can add `&libraries=visualization` to the script URL:
    // https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=visualization
    this.displayedColumns = this.defaultColumns.slice();

    // this.apiLoaded = httpClient
    //   .jsonp(
    //     'https://maps.googleapis.com/maps/api/js?key=AIzaSyDBbeYJuMxvAYNEsXhm-xXI1CQZKakQ-2Y',
    //     'callback'
    //   )
    //   .pipe(
    //     map(() => true),
    //     catchError(() => of(false))
    // );
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    // this.startLocationTracking();;
    this.getAllLoggedInDriver();
    this.getAllOngoingTrip();
  }


  startLocationTracking() {
    this.getCurrentLocation(); // Initial fetch

    // Set interval to fetch location every 5 minutes (300000 ms)
    this.intervalId = setInterval(() => {
      this.getCurrentLocation();
    }, 1000);
    // }, 120000);
  }



  getCurrentLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          // Update the map's center and current location
          this.center = { lat: latitude, lng: longitude };
          this.currentLocation = { lat: latitude, lng: longitude };

          // Get the address and add it to the history
          this.getAddressFromCoordinates(latitude, longitude).then((address: any) => {
            this.locationHistory.push({
              latitude,
              longitude,
              address,
              timestamp: new Date()
            });

            console.log('Current Location:', latitude, longitude, address);
            console.log('Location History:', this.locationHistory);
            this.originalData = this.locationHistory as any[];
            this.dataSource.data = this.locationHistory as any[];
          });
        },
        (error) => {
          console.error('Error getting location', error);
        }
      );
    } else {
      console.error('Geolocation is not supported by this browser.');
    }
  }

  getAllLoggedInDriver() {
    this.gpsService.getAllLoggedInDriver().subscribe((res: any) => {
      console.log("getAllLoggedInDriver", res)
      this.drivers = res;
      // Center the map on the first driver (if available)
      if (this.drivers.length > 0) {
        this.center = {
          lat: this.drivers[0].latitude,
          lng: this.drivers[0].longitude,
        };
      }
      console.log("this.drivers", this.drivers);
      this.originalData = this.drivers as any[];
      this.dataSource.data = this.drivers as any[];

    })
  }

  getAllOngoingTrip(){
    this.gpsService.getAllOngoingTrip().subscribe((res: any) => {
      console.log("getAllOngoingTrip", res)
      this.ongoingTrip = res;
      this.originalTripData = this.ongoingTrip as any[];
      this.tripdataSource.data = this.ongoingTrip as any[];
    })
  }

  // Refresh the latest location of all drivers
  async refreshDriverLocations() {
    // for (let driver of this.drivers) {
    //   console.log("driver.uid",driver.id)
    //   await this.authService.getUserLocation(true,driver.id);
    // }
    this.getAllLoggedInDriver();
  }

  // Use Google Maps Geocoder to get an address from latitude and longitude
  // getAddressFromCoordinates(latitude: number, longitude: number) {
  //   const geocoder = new google.maps.Geocoder();
  //   const latlng = { lat: latitude, lng: longitude };

  //   geocoder.geocode({ location: latlng }, (results, status) => {
  //     if (status === 'OK') {
  //       if (results![0]) {
  //         let currentAddress = results![0].formatted_address;
  //         console.log('Address:', currentAddress);
  //       } else {
  //         console.error('No results found');
  //       }
  //     } else {
  //       console.error('Geocoder failed due to:', status);
  //     }
  //   });
  // }

  // Use Google Maps Geocoder to get all address details from latitude and longitude
  getAddressFromCoordinates(latitude: number, longitude: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();
      const latlng = { lat: latitude, lng: longitude };

      geocoder.geocode({ location: latlng }, (results, status) => {
        if (status === 'OK') {
          if (results && results[0]) {
            const address = results[0].formatted_address;
            resolve(address); // Resolve the address
          } else {
            console.error('No results found');
            resolve('Address not found'); // Fallback address
          }
        } else {
          console.error('Geocoder failed due to:', status);
          reject(`Geocoder failed: ${status}`);
        }
      });
    });
  }

  // getCurrentLocation() {
  //     this.locationService.getLocation().subscribe((location: any) => {
  //       console.log('location', location);
  //     })
  // }

  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    // this.locationService.userLocations.subscribe(locations => {
    //   console.log('locations', locations);

    //   this.markerPositions = locations.map(location => {
    //     return {
    //       lat: location.lat,
    //       lng: location.lng,
    //     };
    //   });

    // this.originalData = locations as any[];
    // this.dataSource.data = locations as any[];
    this.applyFilters();
    // });
  }



  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/');
  }

  exportAsExcel() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'UserProfile.xlsx');
  }

  exportAsPDF() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    // XLSX.writeFile(wb, 'UserProfile.xlsx');

    const json = XLSX.utils.sheet_to_json(ws);
    console.log('json', json);
    // const docDefinition = { content: html };

    // const docDefinition = {
    //   content: [
    //     { text: 'Tables', style: 'header' },
    //     'Official documentation is in progress, this document is just a glimpse of what is possible with pdfmake and its layout engine.',
    //     {
    //       text: 'A simple table (no headers, no width specified, no spans, no styling)',
    //       style: 'subheader',
    //     },
    //     'The following table has nothing more than a body array',
    //     {
    //       style: 'tableExample',
    //       table: {
    //         body: [
    //           ['Column 1', 'Column 2', 'Column 3'],
    //           ['One value goes here', 'Another one here', 'OK?'],
    //         ],
    //       },
    //     },
    //   ],

    //   styles: {
    //     header: {
    //       fontSize: 18,
    //       bold: true,
    //       margin: [0, 0, 0, 10],
    //     },
    //     subheader: {
    //       fontSize: 16,
    //       bold: true,
    //       margin: [0, 10, 0, 5],
    //     },
    //     tableExample: {
    //       margin: [0, 5, 0, 15],
    //     },
    //   },
    // };

    // pdfMake.createPdf(docDefinition).download('test.pdf');

    const docDefinition = {
      content: [
        { text: 'GPS', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };

    pdfMake.createPdf(docDefinition).download('GPS' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];

      cols.forEach(function (column: string | number) {
        dataRow.push(row[column].toString());
      });

      body.push(dataRow);
    });

    return body;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;

      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value: any) =>
          value.toString().toLowerCase().includes(searchValue)
        )
      );

      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
    }
  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);

      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }

      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }

    this.applyFilters();
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    this.activeFilters = activeFilters;

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;

        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }

        if (!found) {
          return false;
        }
      }

      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    // this.vtmService.testQuery();
    // this.vtmService.createFilterQuery(this.filters);

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
      // this.displayedColumns.push(col);
    }
  }

  ngOnDestroy() {
    // Clear the interval when the component is destroyed
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}
