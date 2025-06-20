import { Time } from "@angular/common";

export enum NotificationChannel {
    DashBoard = "DashBoard",
    WhatsApp = "WhatsApp",
    SMS = "SMS",
    Email = "Email"
}

export enum NotificationFrequency {
    Immediately = 'Immediately',
    DailyDigest = 'Daily Digest',
    WeeklySummary = 'Weekly Summary',
}

export enum RecipientType {
    User = "User",
    Role = "Role"
}

//foreign keys
export interface UserInfo {
    id: string;
    name: string;
}

export interface RoleInfo {
    id: string;
    name: string;
}

export interface ModuleInfo {
    id: string;
    name: string;
    screenInfo: ScreenInfo[];
}

export interface ScreenInfo{
    id: string;
    name: string;
}

const UserMaster: UserInfo[] = [
    { id: '1', name: 'Siddharth Das' },
    { id: '2', name: 'Stuti' },
    { id: '3', name: 'Riya Chauhan' },
    { id: '4', name: 'Sandip Poojara' },
];

const RoleMaster: RoleInfo[] = [
    { id: '1', name: 'Admin' },
    { id: '2', name: 'User' },
    { id: '3', name: 'Shared User' },
    { id: '4', name: 'Guest' },
];

const ModuleMaster: ModuleInfo[] = [
    {
        id: '1',
        name:'Maintenance',
        screenInfo: [
            { id: '1', name: 'Add Maintenance' },
            { id: '2', name: 'Update Maintenance' },
            { id: '3', name: 'Delete Maintenance' },
            { id: '4', name: 'View Maintenance' },
        ]
    }
];

export interface NotificationSetting {
    id: string //unique identifier
    recipientType: RecipientType; //recipientType
    alertType: AlertType; //moduleInfo
    isExpanded?: boolean; // Flag for expand/collapse functionality
}

export interface AlertType {
    id: string;
    screenInfo: ScreenInfo;
    Alerts: AlertInformation;
}

export interface AlertInformation {
    id: string;
    frequencyInformation: AlertFrequency;
    channel: NotificationChannel;
}

export interface AlertFrequency {
    id: string;
    frequency: NotificationFrequency;
    triggerTime?: Time; // Optional time for scheduled notifications (DailyDigest, WeeklySummary)
    triggerDay?: string; // Optional day for weekly summaries (e.g., "Monday")
}

export const ELEMENT_DATA: NotificationSetting[] = [
    // Notification for Users on "Add Maintenance" screen (InApp, Immediately)
    {
      id: 'setting-1',
      recipientType: RecipientType.User, // Targeting all users
      alertType: {
        id: 'alertType-1',
        screenInfo: {
          id: '1', // Matches ID in "Maintenance" module's first screenInfo
          name: 'Add Maintenance',
        },
        Alerts: {
          id: 'alert-1',
          frequencyInformation: {
            id: 'frequency-1',
            frequency: NotificationFrequency.Immediately,
          },
          channel: NotificationChannel.DashBoard,
        },
      },
    },
  
    // Notification for Role "Admin" on "Update Maintenance" screen (Email, DailyDigest, 10:00 AM)
    {
      id: 'setting-2',
      recipientType: RecipientType.Role, // Targeting Role "Admin"
      alertType: {
        id: 'alertType-2',
        screenInfo: {
          id: '2', // Matches ID in "Maintenance" module's second screenInfo
          name: 'Update Maintenance',
        },
        Alerts: {
          id: 'alert-2',
          frequencyInformation: {
            id: 'frequency-2',
            frequency: NotificationFrequency.DailyDigest,
          },
          channel: NotificationChannel.Email,
        },
      },
    },
  
    // Notification for all Users on "Delete Maintenance" screen (SMS, Weekly Summary, Monday)
    {
      id: 'setting-3',
      recipientType: RecipientType.User, // Targeting all users
      alertType: {
        id: 'alertType-3',
        screenInfo: {
          id: '3', // Matches ID in "Maintenance" module's third screenInfo
          name: 'Delete Maintenance',
        },
        Alerts: {
          id: 'alert-3',
          frequencyInformation: {
            id: 'frequency-3',
            frequency: NotificationFrequency.WeeklySummary,
            triggerDay: 'Monday',
          },
          channel: NotificationChannel.SMS,
        },
      },
    },
  
    // Add more notification settings here based on your requirements
  ];