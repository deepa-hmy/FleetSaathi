import { Timestamp } from "@angular/fire/firestore";

export interface ActivityLog{      
    userId:string;
    name:string;
    serviceName:string;
    profileImg: string;
    designation: string; 
    module: string;
    page:string;
    action: string;
    description: string|'';
    timestamp: Timestamp | Date;   
    details: any[];
 
    
  
  }
  