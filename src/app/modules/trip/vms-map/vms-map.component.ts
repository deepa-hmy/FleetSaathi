import { ChangeDetectorRef, Component, ElementRef, Input, NgZone, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, FormControl } from '@angular/forms';
import { GoogleMap, MapInfoWindow, MapMarker } from '@angular/google-maps';
import { LatLng } from 'leaflet';
import { LatitudeLongtitudeLiteral } from 'src/app/shared/interfaces/trip-schedule';
import { AutoCompletePlaceComponent } from '../auto-complete-place/auto-complete-place.component';
import { TripScheduleService } from '../trip-schedule/trip-schedule.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-vms-map',
  templateUrl: './vms-map.component.html',
  styleUrls: ['./vms-map.component.scss']
})
export class VmsMapComponent implements OnInit {
  @ViewChild(GoogleMap, { static: false }) map: GoogleMap;
  @ViewChild(MapInfoWindow, { static: false }) info: MapInfoWindow;
  @Input() routeInfoForm: FormGroup;
  @ViewChild('autoCompletePlace') autoCompletePlace!: AutoCompletePlaceComponent;
  @ViewChild('routeButton', { static: false }) routeButton!: ElementRef;

  zoom = 12;
  center: google.maps.LatLngLiteral;
  options: google.maps.MapOptions = {
    zoomControl: false,
    scrollwheel: false,
    disableDoubleClickZoom: true,
    // mapTypeId: 'hybrid',
    mapTypeId: 'roadmap',
    maxZoom: 20,
    minZoom: 1,
    keyboardShortcuts: false,
  };
  markers: LatitudeLongtitudeLiteral[] = [];
  markerIdCounter: number = 0; // Unique ID counter for markers
  infoContent = '';
  mapMarkers: google.maps.Marker[] = [];
  getLabelForList(index: number): string {
  return String.fromCharCode(65 + index);
}
  directionsService: google.maps.DirectionsService;
  directionsRenderer: google.maps.DirectionsRenderer;
  distanceMatrixService: google.maps.DistanceMatrixService;
  addedStop: LatitudeLongtitudeLiteral | undefined;
  option: { animation: google.maps.Animation.DROP };
  distance: Distance = {
    text: '',
    value: 0
  };
  duration: Duration = {
    text: '',
    value: 0
  };
  showAutoComplete = false;
  showAutoCompleteFor: boolean[] = [];
  private uniqueIndexCounter: number = 1;
  constructor(private fb: FormBuilder, public zone: NgZone,
    public tripScheduleService: TripScheduleService,
    public cdRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
    console.log("routeInfoForm", this.routeInfoForm);
    navigator.geolocation.getCurrentPosition((position) => {
      this.center = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    });

    this.directionsService = new google.maps.DirectionsService();
    this.directionsRenderer = new google.maps.DirectionsRenderer();
    this.distanceMatrixService = new google.maps.DistanceMatrixService();
    if (this.map && this.map.googleMap) {
      this.directionsRenderer.setMap(this.map.googleMap);
    }

    if (!this.routeInfoForm) {
      this.routeInfoForm = this.fb.group({
        origin: [''],
        destination: [''],
        stops: [[]],
        distance: [0],
        time: [0]
      })
    } else {
      this.routeInfoForm.patchValue({
        origin: this.routeInfoForm.value.origin,
        destination: this.routeInfoForm.value.destination,
        stops: this.routeInfoForm.value.stops,
        distance: this.routeInfoForm.value.distance,
        time: this.routeInfoForm.value.duration
      })
      this.updateMarkers();
      this.calculateAndDisplayRoute();
      this.calculateAndDisplayDistanceMatrix();
    }
  }
  clearMarkersAndRoute() {
    // Clear existing markers
    this.markers = [];

    // Clear the directions from the map
    if (this.directionsRenderer) {
      this.directionsRenderer.setMap(null);
    }
  }

  zoomIn() {
    if (this.options && this.options.maxZoom) {
      if (this.zoom < this.options.maxZoom) this.zoom++;
    }
  }

  zoomOut() {
    if (this.options && this.options.minZoom) {
      if (this.zoom > this.options.minZoom) this.zoom--;
    }
  }

  getAlphabet(index: number): string {
    return String.fromCharCode(65 + index); // 65 is the ASCII code for 'A'
  }

  addMarker(place: LatitudeLongtitudeLiteral) {
    // if (place) {
    //   this.center = place;
    // }

    this.markers.push({
      // index: this.markers.length + 1,
      index: (this.markers.length + 1),
      latitude: place.latitude + ((Math.random() - 0.5) * 2) / 10,
      longitude: place.longitude + ((Math.random() - 0.5) * 2) / 10,
      placeName: place.placeName
    });
  }

  removeMarker(index: number) {
    console.log("index", index);
    console.log("this.markers", this.markers);

    this.markers = this.markers.filter(marker => marker.index !== index);
    console.log("this.markers", this.markers);

    // this.routeInfoForm.value.stops = this.routeInfoForm.value.stops.filter((stop: { index: number; }) => stop.index !== index);
    const stopsFormArray = this.routeInfoForm.get('stops') as FormArray;
    console.log("stopsFormArray", stopsFormArray);

    // Clear existing stops from the form array
    while (stopsFormArray.length !== 0) {
      stopsFormArray.removeAt(0);
    }

    // Re-add updated markers to the stops form array
    this.markers.forEach(marker => {
      stopsFormArray.push(this.createStopFormGroup(marker));
    });



    this.calculateAndDisplayRoute();
    this.calculateAndDisplayDistanceMatrix();
  }
  createStopFormGroup(stop: any): FormGroup {
    return new FormGroup({
      index: new FormControl(stop.index),
      placeName: new FormControl(stop.placeName),
      latitude: new FormControl(stop.latitude),
      longitude: new FormControl(stop.longitude)
    });
  }
  // openInfo(marker: MapMarker, content: string) {
  //   this.infoContent = content;
  //   this.info.open(marker);
  // }

  getAddress(place: any) {
    console.log("get places", place);
    this.routeInfoForm.get('origin')?.patchValue(
      {
        index: 0,
        latitude: place.geometry?.location?.lat(),
        longitude: place.geometry?.location?.lng(),
        placeName: place['formatted_address'],
      }
    );
    if (this?.routeInfoForm.get('origin')!.value && this?.routeInfoForm.get('destination')!.value) {
      console.log("routeForm", this?.routeInfoForm.get('origin')!.value);
      console.log("routeForm", this?.routeInfoForm.get('destination')!.value);
      // this.calculateAndDisplayRoute()
      // this.calculateAndDisplayDistanceMatrix()
      this.routeButton.nativeElement.click();
    }


  }

  drop(event: CdkDragDrop<any[]>) {
    console.log("this.markers", this.markers);
    moveItemInArray(this.markers, event.previousIndex, event.currentIndex);
    console.log("this.markers", this.markers);
    // You might want to save the updated order to 
    // a service or local storage
    this.calculateAndDisplayRoute()
  }

  getEstablishmentAddress(place: any) {
    console.log("places", place);
    this.routeInfoForm.get('destination')?.patchValue(
      {
        index: 0,
        latitude: place.geometry?.location?.lat(),
        longitude: place.geometry?.location?.lng(),
        placeName: place['formatted_address']
      }
    );
    if (this?.routeInfoForm.get('origin')!.value && this?.routeInfoForm.get('destination')!.value) {
      console.log("routeForm", this?.routeInfoForm.get('origin')!.value);
      console.log("routeForm", this?.routeInfoForm.get('destination')!.value);
      this.calculateAndDisplayRoute()
      this.calculateAndDisplayDistanceMatrix()
      this.routeButton?.nativeElement.click();
    }
  }

  // getStops(place: any) {
  //   this.addedStop = {
  //     index: this.markers.length + 1,
  //     latitude: place.geometry?.location?.lat(),
  //     longitude: place.geometry?.location?.lng(),
  //     placeName: place['formatted_address']
  //   };
  //   this.calculateAndDisplayRoute();
  //    this.calculateAndDisplayDistanceMatrix();
  // }

  getStops(place: any, index: number | null = null) {
    console.log("this.marker", this.markers);
    this.addedStop = {
      index: this.markers.length + 1,
      latitude: place.geometry?.location?.lat(),
      longitude: place.geometry?.location?.lng(),
      placeName: place['formatted_address']
    };

    if (this.addedStop) {
      this.cdRef.detectChanges();
      this.showAutoComplete = false;
      const stops = this.routeInfoForm.get('stops') as FormArray;
      let newStop = stops.value.filter((x: any) => x.placeName == this.addedStop?.placeName);
      console.log("newStop", newStop);
      if (newStop.length == 0) {
        stops.push(this.fb.control(this.addedStop));
        // this.addMarker(this.addedStop);
        if (index === null) {
          // Add at the top
          this.markers.unshift(this.addedStop); 
          console.log("Markers",this.markers);
          
        } else {
          // Add at the specified index (in-between)
          this.markers.splice(index + 1, 0, this.addedStop); 
        }  
        console.log("this.markers", this.markers);
        this.autoCompletePlace.emitStopAdded();
        this.calculateAndDisplayRoute(); // Recalculate the route with the new stop
        this.cdRef.detectChanges();
        this.calculateAndDisplayDistanceMatrix();
        this.calculateDistances();
      }
    }
    this.addedStop = undefined;
  }

  addStop() {
    // this.showAutoComplete = true;
    this.showAutoComplete = !this.showAutoComplete
  }

  // addStop() {
  //   this.showAutoComplete = true;
  //   if (this.addedStop) {
  //     this.showAutoComplete = false;
  //     const stops = this.routeInfoForm.get('stops') as FormArray;
  //     let newStop = stops.value.filter((x: any) => x.placeName == this.addedStop?.placeName);
  //     if (newStop.length == 0) {
  //       stops.push(this.fb.control(this.addedStop));
  //       this.addMarker(this.addedStop);
  //       this.autoCompletePlace.emitStopAdded();
  //       this.calculateAndDisplayRoute(); // Recalculate the route with the new stop
  //       this.calculateAndDisplayDistanceMatrix();
  //     }
  //   }
  //   this.addedStop = undefined;
  // }

  toggleAutoCompleteFor(index: number) {
    this.showAutoCompleteFor[index] = !this.showAutoCompleteFor[index]; // Toggle the specific auto-complete input
  }

  calculateAndDisplayRoute() {
    let originPlace = this.routeInfoForm.get('origin')?.value;
    // console.log("originPlace",originPlace);

    let destinationPlace = this.routeInfoForm.get('destination')?.value;
    // console.log("destinationPlace",destinationPlace);

    //if originPlace and destinationPlace is not present then return
    if (!originPlace || !destinationPlace) {
      return;
    }

    // // const stops = this.routeInfoForm.get('stops')?.value || [];
    // console.log("this.markers",this.markers);
    const stops = this.markers || [];
    const waypoints = stops.map((stop: any) => ({
      location: new google.maps.LatLng(stop.latitude, stop.longitude),
      stopover: true
    }));
this.mapMarkers.forEach(m => m.setMap(null));
this.mapMarkers = [];

// Full ordered list: A = origin, B–E = stops, F = destination
const points = [
  originPlace,
  ...stops,
  destinationPlace
];
// Create markers with A → F labels
points.forEach((point, index) => {
  let label = "";

  if (index === 0) {
    label = "A";                       // Start
  } else if (index === points.length - 1) {
    label = String.fromCharCode(65 + points.length - 1); // Last
  } else {
    label = String.fromCharCode(65 + index); // Middle letters (B, C, D...)
  }

  const marker = new google.maps.Marker({
    position: { lat: point.latitude, lng: point.longitude },
    map: this.map.googleMap,
    label: label
  });

  // save marker so we can clear later
  this.mapMarkers.push(marker);
});
    // console.log("waypoints",waypoints);
    this.directionsService.route({
      origin: new google.maps.LatLng(originPlace.latitude, originPlace.longitude),
      destination: new google.maps.LatLng(destinationPlace.latitude, destinationPlace.longitude),
      waypoints: waypoints,
      travelMode: google.maps.TravelMode.DRIVING
    }, (response, status) => {
      if (status === 'OK') {
        // console.log("response Ok",response);
        this.directionsRenderer.setDirections(response);
        if (this.map && this.map.googleMap) {
          // console.log("this.map.googleMap",this.map.googleMap);
          this.directionsRenderer.setMap(this.map.googleMap);
        }
      } else {
        if (this.routeInfoForm.touched) { window.alert('Directions request failed due to ' + status); }
      }
    });
  }
  calculateAndDisplayDistanceMatrix() {
    let originPlace = this.routeInfoForm.get('origin')?.value;
    // console.log("originPlace", originPlace);
    let destinationPlace = this.routeInfoForm.get('destination')?.value;
    // console.log("destinationPlace", destinationPlace);

    //if originPlace and destinationPlace is not available then return
    if (!originPlace || !destinationPlace) {
      return;
    }

    const stops = this.markers || [];
    // console.log("this.markers", this.markers);

    // Create an array including origin, stops, and destination
    const waypoints = [originPlace, ...stops, destinationPlace];
    // console.log("waypoints", waypoints);

    const promises = [];

    for (let i = 0; i < waypoints.length - 1; i++) {
      const origins = [new google.maps.LatLng(waypoints[i].latitude, waypoints[i].longitude)];
      // console.log("origins", origins);
      const destinations = [new google.maps.LatLng(waypoints[i + 1].latitude, waypoints[i + 1].longitude)];
      // console.log("destinations", destinations);

      const request = {
        origins: origins,
        destinations: destinations,
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
        avoidHighways: false,
        avoidTolls: false,
      };
      // console.log("reques", request);

      // Push the promise returned by the Distance Matrix API call into the array
      promises.push(this.distanceMatrixService.getDistanceMatrix(request));
    }

    // Use Promise.all to handle all the API calls
    Promise.all(promises).then((responses) => {
      let totalDistance = 0;
      let totalDuration = 0;
      // console.log("responses", responses);

      responses.forEach(response => {
        if (response && response.rows.length > 0) {
          let responseFirstRow = response.rows[0];
          if (responseFirstRow && responseFirstRow.elements.length > 0) {
            let element = responseFirstRow.elements[0];
            if (element.status === 'OK') {
              totalDistance += element.distance.value;
              totalDuration += element.duration.value;
            }
          }
        }
      });
      // console.log("totalDistance", totalDistance);
      let distanceInKm = (totalDistance / 1000).toFixed(1) + " km";
      // console.log("distanceInKm", distanceInKm);

      //  let durationInMinutes = Math.round(totalDuration / 60) + " mins";
      const hours = Math.floor(totalDuration / 3600);
      const minutes = Math.floor((totalDuration % 3600) / 60);
      let durationInHoursAndMinutes = `${hours} hrs ${minutes} mins`;
      this.distance.text = distanceInKm;
      this.duration.text = durationInHoursAndMinutes;
      // Update the form with total distance and duration
      this.routeInfoForm.get('distance')?.patchValue(totalDistance);
      this.routeInfoForm.get('duration')?.patchValue(totalDuration);
    }).catch((error) => {
      console.error('Error with Distance Matrix API', error);
    });
  }

  // getTotalDistanceOrDuration(data: any , type:string) {
  //   let destinationPlace = data; // Expecting this to contain latitude and longitude
  //   let originPlace = this.routeInfoForm.get('origin')?.value; // Expecting this to contain latitude and longitude

  //   console.log("destinationPlace", destinationPlace);
  //   console.log("originPlace", originPlace);
  //   const waypoints = [originPlace , destinationPlace];
  //   console.log("waypoints", waypoints);

  //   const promises = [];

  //   for (let i = 0; i < waypoints.length - 1; i++) {
  //     const origins = [new google.maps.LatLng(waypoints[i].latitude, waypoints[i].longitude)];
  //     console.log("origins", origins);
  //     const destinations = [new google.maps.LatLng(waypoints[i + 1].latitude, waypoints[i + 1].longitude)];
  //     console.log("destinations", destinations);

  //     const request = {
  //       origins: origins,
  //       destinations: destinations,
  //       travelMode: google.maps.TravelMode.DRIVING,
  //       unitSystem: google.maps.UnitSystem.METRIC,
  //       avoidHighways: false,
  //       avoidTolls: false,
  //     };
  //     console.log("reques", request);

  //     // Push the promise returned by the Distance Matrix API call into the array
  //     promises.push(this.distanceMatrixService.getDistanceMatrix(request));
  //   }

  //   // Use Promise.all to handle all the API calls
  //   Promise.all(promises).then((responses) => {
  //     let totalDistance = 0;
  //     let totalDuration = 0;
  //     console.log("responses", responses);

  //     responses.forEach(response => {
  //       if (response && response.rows.length > 0) {
  //         let responseFirstRow = response.rows[0];
  //         if (responseFirstRow && responseFirstRow.elements.length > 0) {
  //           let element = responseFirstRow.elements[0];
  //           if (element.status === 'OK') {
  //             totalDistance += element.distance.value;
  //             totalDuration += element.duration.value;
  //           }
  //         }
  //       }
  //     });
  //     console.log("totalDistance", totalDistance);
  //     let distanceInKm = (totalDistance / 1000).toFixed(1) + " km";
  //     return distanceInKm
  //     // console.log("distanceInKm", distanceInKm);


  //   }).catch((error) => {
  //     console.error('Error with Distance Matrix API', error);
  //   });

  // }


  //   distances: string[] = []; // Array to store distance results

  //   getTotalDistance(data: any): Promise<string> { // working and return the total Distance 
  //     return new Promise((resolve, reject) => {
  //         let destinationPlace = data; // Expecting this to contain latitude and longitude
  //         let originPlace = this.routeInfoForm.get('origin')?.value; // Expecting this to contain latitude and longitude

  //         const waypoints = [originPlace, destinationPlace];
  //         const promises = [];

  //         for (let i = 0; i < waypoints.length - 1; i++) {
  //             const origins = [new google.maps.LatLng(waypoints[i].latitude, waypoints[i].longitude)];
  //             const destinations = [new google.maps.LatLng(waypoints[i + 1].latitude, waypoints[i + 1].longitude)];

  //             const request = {
  //                 origins: origins,
  //                 destinations: destinations,
  //                 travelMode: google.maps.TravelMode.DRIVING,
  //                 unitSystem: google.maps.UnitSystem.METRIC,
  //                 avoidHighways: false,
  //                 avoidTolls: false,
  //             };

  //             promises.push(this.distanceMatrixService.getDistanceMatrix(request));
  //         }

  //         Promise.all(promises).then((responses) => {
  //             let totalDistance = 0;
  //           console.log("responses",responses);

  //             responses.forEach(response => {
  //                 if (response && response.rows.length > 0) {
  //                     let element = response.rows[0].elements[0];
  //                     if (element.status === 'OK') {
  //                         totalDistance += element.distance.value; // in meters
  //                     }
  //                 }
  //             });

  //             let distanceInKm = (totalDistance / 1000).toFixed(1) + " km"; // Format distance
  //             console.log("distanceInKm",distanceInKm);

  //             resolve(distanceInKm);
  //         }).catch((error) => {
  //             console.error('Error with Distance Matrix API', error);
  //             reject(error);
  //         });
  //     });
  // }


  // calculateDistances() { //working and return the total Distance 
  //   this.distances = []; // Reset distances array
  //   for (const data of this.markers) {
  //       this.getTotalDistance(data).then(distance => {
  //           this.distances.push(distance);
  //       }).catch(error => {
  //           console.error("Error fetching distance:", error);
  //           this.distances.push("N/A"); // Handle error case
  //       });
  //   }
  // }




  distanceData: { distance: string; duration: string }[] = []; // Array to store distance and duration results for each marker

  // Method to calculate the distance and duration from origin to the given destination (marker)
  getTotalDistanceAndDuration(data: any): Promise<{ distance: string; duration: string }> {
    return new Promise((resolve, reject) => {
      let destinationPlace = data; // Expecting this to contain latitude and longitude
      let originPlace = this.routeInfoForm.get('origin')?.value; // Expecting this to contain latitude and longitude

      const waypoints = [originPlace, destinationPlace];
      const promises = []; // Array to hold promises for async operations

      // Loop through the waypoints to create distance requests
      for (let i = 0; i < waypoints.length - 1; i++) {
        const origins = [new google.maps.LatLng(waypoints[i].latitude, waypoints[i].longitude)];
        const destinations = [new google.maps.LatLng(waypoints[i + 1].latitude, waypoints[i + 1].longitude)];

        // Construct the request object for the Distance Matrix API
        const request = {
          origins: origins,
          destinations: destinations,
          travelMode: google.maps.TravelMode.DRIVING,
          unitSystem: google.maps.UnitSystem.METRIC,
          avoidHighways: false,
          avoidTolls: false,
        };

        // Push the API call promise into the array
        promises.push(this.distanceMatrixService.getDistanceMatrix(request));
      }

      // Use Promise.all to handle all the distance calculation requests
      Promise.all(promises).then((responses) => {
        let totalDistance = 0; // Initialize total distance
        let totalDuration = 0; // Initialize total duration

        // Process the responses from the API
        responses.forEach(response => {
          if (response && response.rows.length > 0) {
            // Extract the first element's distance and duration if the status is OK
            let element = response.rows[0].elements[0];
            if (element.status === 'OK') {
              totalDistance += element.distance.value; // Accumulate distance in meters
              totalDuration += element.duration.value; // Accumulate duration in seconds
            }
          }
        });

        // Convert total distance from meters to kilometers and format it
        let distanceInKm = (totalDistance / 1000).toFixed(1) + " km";

        // Calculate hours and minutes for duration
        const hours = Math.floor(totalDuration / 3600);
        const minutes = Math.floor((totalDuration % 3600) / 60);
        let durationInHoursAndMinutes = `${hours} hrs ${minutes} mins`; // Format duration

        // Resolve the promise with the formatted distance and duration
        resolve({ distance: distanceInKm, duration: durationInHoursAndMinutes });
      }).catch((error) => {
        console.error('Error with Distance Matrix API', error);
        reject(error); // Reject promise on error
      });
    });
  }


  // Method to calculate distances and durations for all markers
  calculateDistances() {
    this.distanceData = []; // Reset distances array to ensure accurate updates
    for (const data of this.markers) {
      // For each marker, call getTotalDistanceAndDuration and handle the promise
      this.getTotalDistanceAndDuration(data).then(result => {
        this.distanceData.push(result); // Store the result containing distance and duration
      }).catch(error => {
        console.error("Error fetching distance and duration:", error);
        this.distanceData.push({ distance: "N/A", duration: "N/A" }); // Handle any errors that occur
      });
    }
  }

  // Method to handle dropdown selection and add new marker
  onDropdownSelect(selectedData: any) {
    this.markers.push(selectedData); // Add the new selected data to markers
    this.calculateDistances(); // Recalculate distances after adding a new marker
  }




  updateMarkers() {
    this.markers = [];
    const stops = this.routeInfoForm.get('stops') as FormArray;
    if (stops && stops.length > 0) {
      stops.controls.forEach(control => {
        const stop = control.value;
        this.addMarker(stop);
      });
    }
  }

  getMarkerPosition(marker: LatitudeLongtitudeLiteral) {
    return new google.maps.LatLng(marker.latitude, marker.longitude);
  }

  saveRouteDetails() {
    if (this.routeInfoForm.value.origin != '' && this.routeInfoForm.value.destination != '') { this.tripScheduleService.createRoute(this.routeInfoForm.value); }
  }
}


export interface Distance {
  text: string;
  value: number;
}

export interface Duration {
  text: string;
  value: number;
}

export interface Element {
  distance: Distance;
  duration: Duration;
  status: string;
}

export interface Row {
  elements: Element[];
}

export interface DistanceMatrixResponse {
  rows: Row[];
  originAddresses: string[];
  destinationAddresses: string[];
}