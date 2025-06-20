export interface VendorMaster {
  id: string;
  vendorName: string;
  vendorService: string;
  address: string;
  city: string;
  state: string;
  pincode: number;
  contactPerson: string;
  primaryContactNumber: string;
  alternateContactNumber?: string;
  primaryEmailId: string;
  alternateEmailId?: string;
  gstNumber?: string;
  panNumber?: string;
  website?: string;
  status: string;
}
