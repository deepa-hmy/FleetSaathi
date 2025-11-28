import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { PassengerDataModel } from 'src/app/shared/interfaces/trip-schedule';

@Component({
  selector: 'app-add-passenger-form',
  templateUrl: './add-passenger-form.component.html',
  styleUrls: ['./add-passenger-form.component.scss']
})
export class AddPassengerFormComponent implements OnInit {
  passengerForm: FormGroup;
  pickUpLocations: string[] = [];
  dropOffLocations: string[] = [];
  availablePickUpLocations: string[] = [];
  availableDropOffLocations: string[] = [];
  passengerData: PassengerDataModel
  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<AddPassengerFormComponent>,
    @Inject(MAT_DIALOG_DATA) public passengerInfo: any,
  ) { }

  ngOnInit(): void {
    const routeDetails = this.passengerInfo.tripData.routeDetails;
    this.pickUpLocations = [];
    this.dropOffLocations = [];

    // this.pickUpLocations.push(routeDetails.origin.placeName);
    // if (Array.isArray(routeDetails.stops)) {
    //   routeDetails.stops.forEach((stop: { placeName: any; }) => this.pickUpLocations.push(stop.placeName));
    // }
    // this.pickUpLocations.push(routeDetails.destination.placeName);
    // if (Array.isArray(routeDetails.stops)) {
    //   routeDetails.stops.forEach((stop: { placeName: any; }) => this.pickUpLocations.push(stop.placeName));
    // }

    this.pickUpLocations.push(routeDetails.origin.placeName);

    if (Array.isArray(routeDetails.stops)) {
      routeDetails.stops.forEach((stop: { placeName: any; }) => {
        if (!this.pickUpLocations.includes(stop.placeName)) {
          this.pickUpLocations.push(stop.placeName);
        }
      });
    }

    if (!this.pickUpLocations.includes(routeDetails.destination.placeName)) {
      this.pickUpLocations.push(routeDetails.destination.placeName);
    }

    this.dropOffLocations.push(routeDetails.destination.placeName);

    if (Array.isArray(routeDetails.stops)) {
      routeDetails.stops.forEach((stop: { placeName: any; }) => {
        if (!this.dropOffLocations.includes(stop.placeName)) {
          this.dropOffLocations.push(stop.placeName)
        }
      });
    }
    // this.dropOffLocations.push(routeDetails.origin.placeName);
    // if (Array.isArray(routeDetails.stops)) {
    //   routeDetails.stops.forEach((stop: { placeName: any; }) => this.dropOffLocations.push(stop.placeName));
    // }
    if (!this.dropOffLocations.includes(routeDetails.origin.placeName)) {
      this.dropOffLocations.push(routeDetails.origin.placeName)
    }
    this.availablePickUpLocations = [...this.pickUpLocations];
    this.availableDropOffLocations = [...this.dropOffLocations];
    this.passengerData = this.passengerInfo.data

    this.passengerForm = this.fb.group({
      passenegerName: [this.passengerData?.passenegerName || '', Validators.required],
      pickUpLocation: [this.passengerData?.pickUpLocation],
      dropOffLocation: [this.passengerData?.dropOffLocation],
      contactNo: [this.passengerData?.contactNo, [Validators.required,Validators.pattern(/^[0-9]{10}$/)]],
      emailId: [this.passengerData?.emailId, [Validators.email]],
      charges: [this.passengerData?.charges]
    });

    this.passengerForm.get('pickUpLocation')?.valueChanges.subscribe(value => {
      this.updateAvailableDropOffLocations(value);
    });

    this.passengerForm.get('dropOffLocation')?.valueChanges.subscribe(value => {
      this.updateAvailablePickUpLocations(value);
    });
  }

  updateAvailablePickUpLocations(selectedDropOffLocation: string): void {
    this.availablePickUpLocations = this.pickUpLocations.filter(location => location !== selectedDropOffLocation);
  }

  updateAvailableDropOffLocations(selectedPickUpLocation: string): void {
    this.availableDropOffLocations = this.dropOffLocations.filter(location => location !== selectedPickUpLocation);
  }

isSubmitted = false;

 
  AddPassenger(): void {
     this.isSubmitted = true;
    // show all red errors immediately
    this.passengerForm.markAllAsTouched(); // forces red errors
    if (this.passengerForm.valid) {
      this.close(this.passengerForm.value);
    }
  }

  close(passengerDetails: PassengerDataModel | undefined) {
    this.dialogRef.close(passengerDetails);
  }

}
