import { Injectable } from '@angular/core';
import { User } from '@angular/fire/auth';
import { getDatabase, ref, set } from 'firebase/database';
import { AuthService } from './auth.service';
import { onValue } from '@angular/fire/database';
import { BehaviorSubject, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  public lat: number;
  public lng: number;
  userLocations: BehaviorSubject<any[]> = new BehaviorSubject<any[]>([]);
  // variable to store our intervalID
  nIntervId: any = null;
  constructor(private authService: AuthService, private http: HttpClient) {
    console.log('Location Service init');
    const db = getDatabase();
    const dbRef = ref(db, '/locations');
    this.getCurrentLocation();

    onValue(
      dbRef,
      snapshot => {
        const locations: any[] = [];
        // console.log('snapshot.val()', snapshot.val());
        snapshot.forEach(childSnapshot => {
          const childKey = childSnapshot.key;
          const childData = childSnapshot.val();
          console.log('childKey', childKey);
          console.log('childData', childData);
          locations.push({ ...childData, userId: childKey });
        });
        this.userLocations.next(locations);
      },
      {
        onlyOnce: false,
      }
    );
  }

  getLocationAtInterval(interval: number) {
    // check if an interval has already been set up
    if (!this.nIntervId) {
      this.nIntervId = setInterval(() => {
        this.getCurrentLocation();
      }, interval);
    }
  }

  getCurrentLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position: GeolocationPosition) => {
          if (position) {
            console.log(
              'Latitude: ' +
              position.coords.latitude +
              'Longitude: ' +
              position.coords.longitude
            );
            this.lat = position.coords.latitude;
            this.lng = position.coords.longitude;
            console.log(this.lat);
            console.log(this.lat);
            // this.getAddress(this.lat, this.lng);
            setTimeout(() => {
              this.setCurrentLocation();
            }, 1000);
          }
        },
        (error: GeolocationPositionError) => console.log(error)
      );
    }
    else {
      alert('Geolocation is not supported by this browser.');
    }
  }

  //set current location to firebase realtime database
  setCurrentLocation() {
    const db = getDatabase();
    set(
      ref(
        db,
        ('locations/' + this.authService.userSubject.getValue()?.uid) as string
      ),
      {
        userName: (this.authService.userSubject.getValue() as User)
          ?.displayName as string,
        lat: this.lat,
        lng: this.lng,
        timestamp: Date.now(),
      }
    );
  }

  stopLocationFetch() {
    clearInterval(this.nIntervId);
  }


  getLocation()  // it is used to get the current location Address 
  {
    return this.http.get('https://ipapi.co/json/');
  }

  // getAddress(lat: number, lng: number): Promise<any> {
  //   return new Promise((resolve, reject) => {
  //     this.http
  //       .get<any>(
  //         `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${environment.googleMapsApiKey}`
  //       )
  //       .pipe(
  //         map((geoData) => {
  //           if (!geoData || !geoData.results || geoData.results.length === 0)
  //             throw null;
  //           return geoData.results[0];
  //         })
  //       )
  //       .subscribe(
  //         (data) => {
  //           console.log("data", data);
  //           resolve(data);
  //         },
  //         (e) => {
  //           reject(e);
  //         }
  //       );
  //   });
  // }

}
