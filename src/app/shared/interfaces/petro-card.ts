import { Timestamp } from '@angular/fire/firestore';
export interface PetroCard {
  issuingCompanyName: any;
  // vendorName: any;
  // id: string;
  cardNumber: string;
  cardName: string;
  issuingCompany: string;
  openingBalance: number;
  closingBalance: number;
  totalRechargeAmount: number;
  totalUsedAmount: number;
  status: string;
  cardStatus: string;
  expiryDate: Timestamp | Date;
  setLimit: boolean;
  dailyLimit: number;
  weeklyLimit: number;
  monthlyLimit: number;
  assignVehicle: any[];
}

export interface PetroCardRecharge {
  status: any;
  referenceNumber: string;
  referenceDate: Timestamp | Date;
  rechargeDate: Timestamp | Date;
  petroCardNumber: string;
  petroCard?: string;
  paymentMode: string;
  amount: number;
  remarks: string;
}


export interface FastTag {
  accountNo: any;
  fastTagId: string | null;            // Unique FastTag ID
  linkedBank: string | null;           // Bank name linked to FastTag
  bankName: string | null;           // Bank name linked to FastTag
  openingBalance: number;              // Initial balance on the card
  closingBalance: number;              // Closing balance (optional)
  totalRechargeAmount: number;         // Total amount recharged
  totalUsedAmount: number;             // Total amount spent
  cardStatus: string;   // Status of the card (default active)
  numberPlate: string;   // Status of the card (default active)
  status: string;                      // Current status (required)
  issuingDate: Timestamp | Date;            // Issue date of the FastTag
  expiryDate: Timestamp | Date;             // Expiry date of the FastTag
  setLimit: boolean;                   // Whether a spending limit is set
  dailyLimit: number | null;           // Daily spending limit
  weeklyLimit: number | null;          // Weekly spending limit
  monthlyLimit: number | null;         // Monthly spending limit
  assignVehicle: string[];             // Assigned vehicle details
}


