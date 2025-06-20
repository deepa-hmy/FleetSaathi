// VMS DB Field Name	Data Type
// title	Text
// type	Text
// description	Text
// renewalFrequency	Numeric
// renewalPeriod	Text
// reminderFrequency	Numeric
// reminderPeriod	Text
// docUrl	Document

export interface DocumentMaster {
  title: string;
  type: string;
  typeValue?: string;
  description: string;
  renewalFrequency: number;
  renewalPeriod: string; //in days 1 month - 30 days, 1 year - 365 days
  reminderFrequency: number;
  reminderPeriod: string; //in days 1 month - 30 days, 1 year - 365 days
  createdAt?: Date;
  updatedAt?: Date;
  status: string
  // docStatus: string
}
