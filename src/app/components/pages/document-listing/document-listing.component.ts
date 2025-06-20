import { Component } from '@angular/core';
interface Document {
  title: string;
  type: string;
  vehiclePhoto: string;
  vehicleNo: string;
  dueDate: Date;
  estimatedCost: number;
  status: 'expired' | 'upcoming' | 'completed';
  actualCost?: number;
}

@Component({
  selector: 'app-document-listing',
  templateUrl: './document-listing.component.html',
  styleUrls: ['./document-listing.component.scss']
})
export class DocumentListingComponent {
  timePeriods = ['One Week', 'One Month', 'Three Months', 'Six Months', 'One Year'];
  selectedPeriod = 'One Month';

  expiredDocuments: Document[] = [
    {
      title: 'Registration Renewal',
      type: 'Registration',
      vehiclePhoto: 'assets/vehicle1.jpg',
      vehicleNo: 'ABC123',
      dueDate: new Date('2023-03-01'),
      estimatedCost: 100,
      status: 'expired'
    }
    // Add more documents as needed
  ];

  upcomingDocuments: Document[] = [
    {
      title: 'Insurance Renewal',
      type: 'Insurance',
      vehiclePhoto: 'assets/vehicle2.jpg',
      vehicleNo: 'XYZ456',
      dueDate: new Date('2024-06-15'),
      estimatedCost: 200,
      status: 'upcoming'
    }
    // Add more documents as needed
  ];

  completedDocuments: Document[] = [
    {
      title: 'Permit Renewal',
      type: 'Permit',
      vehiclePhoto: 'assets/vehicle3.jpg',
      vehicleNo: 'LMN789',
      dueDate: new Date('2023-05-20'),
      estimatedCost: 150,
      status: 'completed',
      actualCost: 150
    }
    // Add more documents as needed
  ];

  renewDocument(document: Document) {
    console.log('Renew document:', document);
    // Implement the renewal logic here
  }

  viewDetails(document: Document) {
    console.log('View details of document:', document);
    // Implement the view details logic here
  }
}
