// export interface NotificationMasterViewModel {
//     id: string;
//     moduleName: string;
//     moduleIcon: string;
//     title: string;
//     triggeredDate: Date;
//     description: string;
//     fullMessage: string;
//     priority: string;
//     status: NotificationStatus;
// }

import { Timestamp } from "@angular/fire/firestore";

export enum NotificationStatus {
    New,
    Read
}

export interface NotificationSettingViewModel {
    notificationId: string;
    name: string;
    dashboard: boolean;
    email: boolean;
    sms: boolean;
    whatsApp: boolean;
    isHeaderRow: boolean;
    isExpanded: boolean; // Make isExpanded optional (can be undefined)
    // parentId?: string; // Make parentId optional (can be undefined)
    showData: boolean;
    // sortOrder: number;
    moduleId: string | undefined;
    // notificationRecipientId: string | undefined;
}

export enum UsageType {
    WhatsApp,
    SMS
}

export enum NotificationType {
    DashBoard = 'DashBoard',
    Email = 'Email',
    SMS = 'SMS',
    WhatsApp = 'WhatsApp',
    AllDashBoard = 'AllDashBoard',
    AllEmail = 'AllEmail',
    AllSMS = 'AllSMS',
    AllWhatsApp = 'AllWhatsApp'
}

export interface UsageViewModel {
    id: string;
    usageType: UsageType;
    totalMessageCount: number;
    messageSentCount: number;
    availableLimitCount: number;
    usageAlert?: UsageAlertViewModel;
}

export interface UsageAlertViewModel {
    id: string;
    usageThreshold?: number;
    alertInfoNumber?: string;
}

export const usageWindows: UsageViewModel[] = [
    {
        id: '1',
        usageType: UsageType.SMS,
        messageSentCount: 100,
        totalMessageCount: 500,
        availableLimitCount: 400,
        usageAlert: {
            id: '1',
            alertInfoNumber: undefined,
            usageThreshold: 300
        }
    },
    {
        id: '2',
        usageType: UsageType.WhatsApp,
        messageSentCount: 200,
        totalMessageCount: 500,
        availableLimitCount: 300,
        usageAlert: {
            id: '1',
            alertInfoNumber: undefined,
            usageThreshold: 300
        }
    }
];

export enum FrequencyType {
    Hourly,
    Daily,
    Weekly,
    Monthly,
    Custom
}

export interface NotificationContentViewModel {
    id: string;
    title: string;
    message: string;
    frequency: FrequencyType;
    ScheduleDate: Date;
    notificationId: string;
    notificationType: NotificationType;
}

export const NOTIFICATION_CONTENTS: NotificationContentViewModel[] = [
    {
        id: '1',
        title: 'Notification Title 1',
        message: 'Notification Message 1',
        frequency: FrequencyType.Hourly,
        ScheduleDate: new Date(),
        notificationId: '1',
        notificationType: NotificationType.DashBoard
    },
    {
        id: '2',
        title: 'Notification Title 2',
        message: 'Notification Message 2',
        frequency: FrequencyType.Hourly,
        ScheduleDate: new Date(),
        notificationId: '2',
        notificationType: NotificationType.Email
    },
    {
        id: '3',
        title: 'Notification Title 3',
        message: 'Notification Message 3',
        frequency: FrequencyType.Hourly,
        ScheduleDate: new Date(),
        notificationId: '3',
        notificationType: NotificationType.WhatsApp
    },
    {
        id: '4',
        title: 'Notification Title 4',
        message: 'Notification Message 4',
        frequency: FrequencyType.Hourly,
        ScheduleDate: new Date(),
        notificationId: '4',
        notificationType: NotificationType.SMS
    },
    {
        id: '5',
        title: 'Notification Title 5',
        message: 'Notification Message 5',
        frequency: FrequencyType.Hourly,
        ScheduleDate: new Date(),
        notificationId: '5',
        notificationType: NotificationType.SMS
    },
];

export interface NotificationRecipientViewModel {
    id: string;
    NotificationRecipientPermissions: NotificationRecipientPermissionViewModel[];
    notificationId: string;
}

export const NOTIFICATION_RECIPIENTS: NotificationRecipientViewModel[] = [
    {
        id: '1',
        notificationId: '1',
        NotificationRecipientPermissions: [
            {
                selectedRoles: ['1', '2', '3', '4'],
                selectedUsers: ['1', '2', '3', '4'],
                notificationType: NotificationType.DashBoard,
                notificationRecipientId: '1'
            },
            {
                selectedRoles: ['1', '2', '3', '4'],
                selectedUsers: ['1', '2', '3', '4'],
                notificationType: NotificationType.Email,
                notificationRecipientId: '1'
            },
            {
                selectedRoles: ['1', '2', '3', '4'],
                selectedUsers: ['1', '2', '3', '4'],
                notificationType: NotificationType.SMS,
                notificationRecipientId: '1'
            },
            {
                selectedRoles: ['1', '2', '3', '4'],
                selectedUsers: ['1', '2', '3', '4'],
                notificationType: NotificationType.WhatsApp,
                notificationRecipientId: '1'
            }
        ],
    },
];

export interface NotificationRecipientPermissionViewModel {
    notificationType: NotificationType;
    selectedRoles: string[];
    selectedUsers: string[];
    notificationRecipientId: string;
}

export interface UserInfo {
    userId: string;
    userName: string;
    userImage: string;
}

export interface RoleInfo {
    roleId: string;
    roleName: string;
    roleIcon: string;
}

export const USERS: UserInfo[] = [
    {
        userId: '1',
        userName: 'User 1',
        userImage: 'assets/img/user/user12.jpg'
    },
    {
        userId: '2',
        userName: 'User 2',
        userImage: 'assets/img/user/user12.jpg'
    },
    {
        userId: '3',
        userName: 'User 3',
        userImage: 'assets/img/user/user12.jpg'
    },
    {
        userId: '4',
        userName: 'User 4',
        userImage: 'assets/img/user/user12.jpg'
    }
];

export const ROLES: RoleInfo[] = [
    {
        roleId: '1',
        roleName: 'Role 1',
        roleIcon: 'assets/img/icon/editor.png'
    },
    {
        roleId: '2',
        roleName: 'Role 2',
        roleIcon: 'assets/img/icon/admin.png'
    },
    {
        roleId: '3',
        roleName: 'Role 3',
        roleIcon: 'assets/img/icon/maintainer.png'
    },
    {
        roleId: '4',
        roleName: 'Role 4',
        roleIcon: 'assets/img/icon/author.png'
    }
];

export interface NotificationRecipientGridModel {
    notificationId: string;
    notificationName: string;
    dashboardUsers: UserInfo[];
    dashboardRoles: RoleInfo[];
    emailUsers: UserInfo[];
    emailRoles: RoleInfo[];
    smsUsers: UserInfo[];
    smsRoles: RoleInfo[];
    whatsAppUsers: UserInfo[];
    whatsAppRoles: RoleInfo[];
    moduleId: string;
    NotificationRecipientPermissionId: string;
}

export interface NotificationFrequencyConfigurationViewModel {
    NotificationFrequencyConfigurationId: string;
    NotificationId: string;
    NotificationType: string;
    ScheduleConfigurationId: string;
    UsageAlertThreshold: number;
    UsageLimitReminder: number;
}

export interface ScheduleConfigurationViewModel {
    ScheduleConfigurationId: string;
    ReferenceId: string;
    Frequency: FrequencyType; // Assuming this can be a string like "daily", "weekly", "monthly", etc.
    ScheduleDate: Date; // Assuming this is a date type
}

export interface NotificationHistoryViewModel {
    id: string;
    notificationId:string;
    // NotificationHistoryId: string;
    moduleName: string;
    moduleIcon: string;
    title: string;
    triggeredDate: Timestamp | Date;
    description: string;
    fullMessage: string;
    priority: string;
    status: NotificationStatus;
    // roleId: string;
    userId: string;
    emailId:string;
    channel:string;
    refDocId:string;
    isRaised:boolean;
    isFailed:boolean;
    failureReason:string;
    contactNumber:number;

  }

export interface NotificationRecipientPermission {
    NotificationRecipientPermissionId: string;
    notificationType: number;
    SelectedUsers: string;
    SelectedRoles: string;
    NotificationId: string;
}

export interface NotificationContentMaster {
    id: string;
    notificationId: string;
    notificationName: string;
    notificationTitle: string;
    notificationMessage: string;
    notificationType: NotificationType;
    selectedFeq: string;
    selectedDay: [];
    selectedDate: [];
    selectedTime: string;
}

export enum ModuleIcon {
    TRIP = `<i class="material-symbols-outlined">trip</i>`,
    DOCUMENT = `<i class="flaticon-add"></i>`,
}

export enum ModuleNames {
    TRIP = 'TRIP',
    DOCUMENT = 'DOCUMENT'
}

// export enum NotificationEnum {
//     DOCUMENT_OVERDUE = "1k76vbEUNbqZx4RboWSg",
//     TRIP_COMPLETION = "2ugVVe3k4bDvVcZPMzbk",
//     // TRIP_START = "9wmiYjy85gs5i5rmfXej",
//     TRIP_START = "W1PyWCuxier9l0t8oi4m", 
//     DOCUMENT_UPCOMING_RENEWAL_ALERT = "N36ZVpVpbRO1WP1jMss1",
//     TRIP_TERMINATION_ALERT = "QaKhFHiOhcrbonW279iO",
//     DOCUMENT_EXPIRED = "hndkwDu9GwTFYh9yhonR",
//     TRIP_INCIDENT = "k3UovN8ezIJ83R532xET",
//     DOCUMENT_RENEWAL = "mbh76qkhilHN1nR4VO5O"
// }


export enum NotificationEnum {
    DOCUMENT_OVERDUE = "",
    TRIP_COMPLETION = "",    
    TRIP_START = "Trip Start Alert", 
    DOCUMENT_UPCOMING_RENEWAL_ALERT = "",
    TRIP_TERMINATION_ALERT = "",
    DOCUMENT_EXPIRED = "",
    TRIP_INCIDENT = "",
    DOCUMENT_RENEWAL = ""
}

export interface Schedule {
    refId: string;
    userIds: string[]; // Assuming usersId is an array of user IDs
    channel: string;
    lastScheduleDate: string; // Assuming date format
    nextScheduleDate: string; // Assuming date format
    frequency: string;
    type: 'Report'; // Constant value
  }