import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-auto-complete-place',
  templateUrl: './auto-complete-place.component.html',
  styleUrls: ['./auto-complete-place.component.scss']
})
export class AutoCompletePlaceComponent {
  @Input() adressType: string;
  @Input() resetAfterEmit: boolean;
  @Output() setAddress: EventEmitter<any> = new EventEmitter();
  @ViewChild('addresstext') addresstext: any;

  // autocompleteInput: string;
  @Input() autocompleteInput: string;
  queryWait: boolean;
  @Output() stopAdded = new EventEmitter<boolean>();

  constructor() {
    console.log("autocompleteInput",this.autocompleteInput);
    
  }

  ngOnInit() {
  }

  emitStopAdded() {
    this.stopAdded.emit(true);
    this.autocompleteInput = '';
  }
  ngAfterViewInit() {
    this.initMap();
  }

  async initMap() {
    var places = new google.maps.places.Autocomplete(this.addresstext.nativeElement);
    console.log("initMas Places",places);    
    google.maps.event.addListener(places, 'place_changed', () => {

      var place = places.getPlace();
      // var address = place.formatted_address;
      // var latitude = place.geometry?.location?.lat();
      // var longitude = place.geometry?.location?.lng();
      this.setAddress.emit(place);
      if (this.resetAfterEmit) {
        // this.autocompleteInput = '';
      }
    });
  }
}
