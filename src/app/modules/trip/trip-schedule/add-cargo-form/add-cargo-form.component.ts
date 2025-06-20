import { Component, EventEmitter, Inject, OnInit, Output } from '@angular/core';
import { FormGroup, FormBuilder, Validators, ValidatorFn, AbstractControl } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CargoDataModel } from 'src/app/shared/interfaces/trip-schedule';

@Component({
  selector: 'app-add-cargo-form',
  templateUrl: './add-cargo-form.component.html',
  styleUrls: ['./add-cargo-form.component.scss']
})
export class AddCargoFormComponent implements OnInit {
  cargoForm: FormGroup;
  pickUpLocations: string[] = [];
  dropOffLocations: string[] = [];
  availablePickUpLocations: string[] = [];
  availableDropOffLocations: string[] = [];
  corgoData: CargoDataModel
  vehicleWeight: any


  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<AddCargoFormComponent>,
    @Inject(MAT_DIALOG_DATA) public cargoInfo: any,
  ) { }

  ngOnInit(): void {
    const routeDetails = this.cargoInfo.tripData.routeDetails;
    this.pickUpLocations = [];
    this.dropOffLocations = [];
    console.log("this.cargoInfo.vtm?.vehicleWeight", this.cargoInfo);
    if (this.cargoInfo.vtm.vehicleWeightyUnit === "Tonne") {
      this.vehicleWeight = this.cargoInfo.vtm?.vehicleWeight ?? 0 * 1000
    }
    else if (this.cargoInfo.vtm.vehicleWeightyUnit === "Quintal") {
      this.vehicleWeight = this.cargoInfo.vtm?.vehicleWeight ?? 0 * 100
    } else {
      this.vehicleWeight = this.cargoInfo.vtm?.vehicleWeight ?? 0;
    }

    console.log("vtm", this.cargoInfo.vtm);
    console.log("vehicleWeight", this.vehicleWeight);



    this.pickUpLocations.push(routeDetails.origin.placeName);
    if (Array.isArray(routeDetails.stops)) {
      routeDetails.stops.forEach((stop: { placeName: any; }) => this.pickUpLocations.push(stop.placeName));
    }

    this.dropOffLocations.push(routeDetails.destination.placeName);
    if (Array.isArray(routeDetails.stops)) {
      routeDetails.stops.forEach((stop: { placeName: any; }) => this.dropOffLocations.push(stop.placeName));
    }
    this.availablePickUpLocations = [...this.pickUpLocations];
    this.availableDropOffLocations = [...this.dropOffLocations];
    this.corgoData = this.cargoInfo.cargoData
    this.cargoForm = this.fb.group({
      consignorName: [this.corgoData?.consignorName],
      consignorContactNo: [this.corgoData?.consignorContactNo, [Validators.pattern(/^\d{10}$/)]],
      consigneeName: [this.corgoData?.consigneeName],
      consigneeContactNo: [this.corgoData?.consigneeContactNo, [Validators.pattern(/^\d{10}$/)]],
      cargoDescription: [this.corgoData?.cargoDescription],
      // weight: [this.corgoData?.weight, [this.weightValidator()]],
      weight: [
        this.corgoData?.weight,
        {
          // validators: [Validators.required, this.weightValidator()],
          validators: [Validators.required,],
          updateOn: 'change' // Triggers validation on every keystroke
        }
      ],
      // weight: [this.corgoData?.weight, [Validators.required, this.weightValidator]], 
      cargoPickUpLocation: [this.corgoData?.cargoPickUpLocation],
      cargoDropOffLocation: [this.corgoData?.cargoDropOffLocation],
      cargoCharges: [this.corgoData?.cargoCharges, [this.chargesValidator()]]
    });
    this.cargoForm.get('cargoPickUpLocation')?.valueChanges.subscribe(value => {
      this.updateAvailableDropOffLocations(value);
    });

    this.cargoForm.get('cargoDropOffLocation')?.valueChanges.subscribe(value => {
      this.updateAvailablePickUpLocations(value);
    });
  }
  updateAvailablePickUpLocations(selectedDropOffLocation: string): void {
    this.availablePickUpLocations = this.pickUpLocations.filter(location => location !== selectedDropOffLocation);
  }
  // weightValidator(): ValidatorFn {
  //   return (control: AbstractControl): { [key: string]: any } | null => {
  //     const value = control.value;
  //     if (value === null || value === undefined || value === '') {
  //       return null; // Don't validate empty values to allow 'required' validator to take over
  //     }
  //     const isValid = value > 0 && /^\d+(\.\d{1,3})?$/.test(value);
  //     return isValid ? null : { invalidWeight: true };
  //   };
  // }

  // weightValidator(): ValidatorFn {
  //   return (control: AbstractControl): { [key: string]: any } | null => {
  //     const value = control.value;

  //     if (value === null || value === undefined || value === '') {
  //       return null; // Let 'required' validator handle empty values
  //     }

  //     // Check if weight is valid (greater than 0 and up to 3 decimal places)
  //     const isValid = value > 0 && /^\d+(\.\d{1,3})?$/.test(value);
  //     if (!isValid) {
  //       return { invalidWeight: true };
  //     }

  //     // Check if weight exceeds `this.vehicleWeight`
  //     if (this.vehicleWeight !== undefined && value > this.vehicleWeight) {
  //       return { maxWeightExceeded: true }; // New validation error
  //     }

  //     return null; // Valid input
  //   };
  // }

  chargesValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const value = control.value;
      if (value === null || value === undefined || value === '') {
        return null; // Don't validate empty values to allow 'required' validator to take over
      }
      const isValid = /^\d+(\.\d{1,2})?$/.test(value);
      return isValid ? null : { invalidCharges: true };
    };
  }
  updateAvailableDropOffLocations(selectedPickUpLocation: string): void {
    this.availableDropOffLocations = this.dropOffLocations.filter(location => location !== selectedPickUpLocation);
  }
  AddCargo(): void {
    if (this.cargoForm.valid) {
      this.close(this.cargoForm.value);
    }
  }

  close(cargoData: CargoDataModel | undefined) {
    this.dialogRef.close(cargoData);
  }

}
