import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable, Subscription, catchError, combineLatest, concatMap, forkJoin, from, map, mergeMap, of, switchMap, take, tap } from "rxjs";
import { NotificationStatus, NotificationRecipientGridModel, NotificationRecipientPermissionViewModel, NotificationFrequencyConfigurationViewModel, NotificationHistoryViewModel, NotificationContentMaster, NotificationEnum, Schedule, ModuleIcon, ModuleNames, NotificationType } from "../../interfaces/notification-master";
import { DocumentData, DocumentReference, Timestamp, where } from "@angular/fire/firestore";
import { AuthService } from "../../services/auth.service";
import { BackendService } from "../../services/backend.service";
import { ToasterService } from "../../services/toaster.service";
import { NotificationChannel } from "../../interfaces/notification-settings-master";
import { UserRoleAssociation, UserRolesAssociationService } from "../user-roles-association/user-roles-association.service";
import { RoleUserAssociationComponent } from "src/app/modules/authorization/role-user-association/role-user-association.component";
import { AutorazationService } from "src/app/modules/authorization/autorazation.service";
import { HorizontalPageBreakBehaviourType } from "jspdf-autotable";

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  notification_recipient_view: NotificationRecipientGridModel[] = [];
  private processing$ = new BehaviorSubject<boolean>(false);
  private notificationRights$ = new BehaviorSubject<any[]>([]);
  notificationSend = false;
  private displayedNotificationIds: Set<string> = new Set(); // Track displayed notification IDs


  constructor(
    public authService: AuthService,
    public backendService: BackendService,
    public toasterService: ToasterService,
    // public userRolesAssociationService: UserRolesAssociationService
    public roleUserAssociationService: AutorazationService
  ) {
    this.getAllNotificationRecipient();
    this.roleUserAssociationService.getAllRoleUserAssociation();
  }

  //#region Common imports
  getAllmasterModules(): Observable<DocumentData[]> {
    return this.backendService
      // .getCollection('MasterModules')
      .getRootCollection('masterFeatures')
      .pipe(
        map((data: DocumentData[]) => {
          // console.log('MasterModules',data);
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  getAllEmployees(): Observable<DocumentData[]> {
    let query = [where('createLoginAccount', '==', true), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
    return this.backendService
      .getCollection('employeeMaster', query)
      .pipe(
        map((data: DocumentData[]) => {
          // console.log('employeeMaster',data);
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  getAllrolesMaster(): Observable<DocumentData[]> {
    let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)] 
    return this.backendService
      .getCollection('rolesMaster',query)
      .pipe(
        map((data: DocumentData[]) => {
          // console.log('rolesMaster',data);
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  getDocumentId(len = 20): string {
    const list = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNPQRSTUVWXYZ123456789";
    let res = "";
    for (let i = 0; i < len; i++) {
      const rnd = Math.floor(Math.random() * list.length);
      res = res + list.charAt(rnd);
    }
    return res;
  }



  //#endregion

  //#region NotificationMaster
  // Method to fetch and transform notification master data
  getAllNotificationMaster(): Observable<NotificationMaster[]> {
    return this.backendService
      .getRootCollection('notificationMaster')
      .pipe(
        map((data: DocumentData[]) => this.transformToNotificationMaster(data))
      );
  }

  // Method to transform raw data into NotificationMaster
  private transformToNotificationMaster(data: DocumentData[]): NotificationMaster[] {
    return data.map(doc => ({
      id: doc["id"],
      moduleId: doc["moduleId"],
      notificationName: doc["notificationName"]
    }));
  }


  async createNotificationMaster(formData: NotificationMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'notificationMaster',
      action: 'create',
      title: formData.notificationName,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('notificationMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('notification added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Notification added');
        return true;
      })
      .catch(error => {
        console.error('notification addition error', error);
        this.toasterService.showToasterWithAction(
          'Notification not able to add',
          'Ok'
        );
        return false;
      });
  }

  getNotificationMaster(id: string) {
    return this.backendService.getRootDocument('notificationMaster', id);
  }

  async updateNotificationMaster(
    id: string,
    formData: NotificationMaster
  ) {
    //console.log('notificationMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'notificationMaster',
      action: 'update',
      title: formData.notificationName,
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('notificationMaster', id, formData, activityObj)
      .then(() => {
        //console.log('notificationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('notificationMaster Updated');
        return true;
      })
      .catch(error => {
        console.error('notificationMaster error', error);
        this.toasterService.showToasterWithAction(
          'notificationMaster Update Failed',
          'Ok'
        );
        return false;
      });
  }

  deleteNotificationMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'notificationMaster',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('notificationMaster', id, activityObj)
      .then(() => {
        //console.log('notificationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('notificationMaster error', error);
        this.toasterService.showToasterWithAction(
          'notificationMaster Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //#endregion

  // //#region NotificationRecipientPermission
  // generateNotificationRecipientId()
  // {
  //   this.backendService
  //     .getCollection('NotificationRecipientPermission')
  //     .pipe()
  // }

  // getAllNotificationRecipientPermission(): Observable<DocumentData[]> {
  //   return this.backendService
  //     .getCollection('NotificationRecipientPermission')
  //     .pipe(
  //       map((data: DocumentData[]) => {
  //         return data;
  //         // return data.sort((a, b) => a['value'].localeCompare(b['value']));
  //       })
  //     );
  // }

  // async createNotificationRecipientPermission(formData: NotificationRecipientPermissionViewModel) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'NotificationRecipientPermission',
  //     action: 'create',
  //     title: 'NotificationRecipientPermission',
  //   };
  //   //check if duplicate name exists
  //   // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
  //   //   'maintenanceSchedule',
  //   //   'vehicleName',
  //   //   formData.vehicleName
  //   // );
  //   // if (nameExists) {
  //   //   this.toasterService.showToasterWithAction(
  //   //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
  //   //     'Ok'
  //   //   );
  //   //   return false;
  //   // }
  //   return this.backendService
  //     .addDocumentNew('NotificationRecipientPermission', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       // the documentReference provides access to the newly created document
  //       //console.log('NotificationRecipientPermission added successfully', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('NotificationRecipientPermission added');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('NotificationRecipientPermission addition error', error);
  //       this.toasterService.showToasterWithAction(
  //         'NotificationRecipientPermission not able to add',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  // getNotificationRecipientPermission(id: string) {
  //   return this.backendService.getDocument('NotificationRecipientPermission', id);
  // }

  // async updateNotificationRecipientPermission(
  //   id: string,
  //   formData: NotificationRecipientPermissionViewModel
  // ) {
  //   //console.log('NotificationRecipientPermission', formData);
  //   this.toasterService.showLoader('Updating...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'notificationMaster',
  //     action: 'update',
  //     title: 'NotificationRecipientPermission',
  //     documentId: id,
  //   };
  //   //check if duplicate maintenance template name exists
  //   // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
  //   //   'maintenanceSchedule',
  //   //   'templateName',
  //   //   formData.templateName,
  //   //   id
  //   // );
  //   // if (nameExists) {
  //   //   this.toasterService.showToasterWithAction(
  //   //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
  //   //     'Ok'
  //   //   );
  //   //   return false;
  //   // }
  //   return this.backendService
  //     .updateDocumentNew('NotificationRecipientPermission', id, formData, activityObj)
  //     .then(() => {
  //       //console.log('NotificationRecipientPermission success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('NotificationRecipientPermission Updated');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('NotificationRecipientPermission error', error);
  //       this.toasterService.showToasterWithAction(
  //         'NotificationRecipientPermission Update Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  // deleteNotificationRecipientPermission(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'NotificationRecipientPermission',
  //     action: 'delete',
  //     title: 'NotificationRecipientPermission',
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('NotificationRecipientPermission', id, activityObj)
  //     .then(() => {
  //       //console.log('NotificationRecipientPermission success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('NotificationRecipientPermission Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('NotificationRecipientPermission error', error);
  //       this.toasterService.showToasterWithAction(
  //         'NotificationRecipientPermission Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  // //#endregion

  //#region NotificationFrequencyConfiguration
  getAllNotificationFrequencyConfiguration() {
    this.backendService
      .getCollection('NotificationFrequencyConfiguration')
      .pipe(
        map((data: DocumentData[]) => {
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  async createNotificationFrequencyConfiguration(formData: NotificationFrequencyConfigurationViewModel) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationFrequencyConfiguration',
      action: 'create',
      title: 'NotificationFrequencyConfiguration',
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('NotificationFrequencyConfiguration', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('NotificationFrequencyConfiguration added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationFrequencyConfiguration added');
        return true;
      })
      .catch(error => {
        console.error('NotificationFrequencyConfiguration addition error', error);
        this.toasterService.showToasterWithAction(
          'NotificationFrequencyConfiguration not able to add',
          'Ok'
        );
        return false;
      });
  }

  getNotificationFrequencyConfiguration(id: string) {
    return this.backendService.getDocument('NotificationFrequencyConfiguration', id);
  }

  async updateNotificationFrequencyConfiguration(
    id: string,
    formData: NotificationRecipientPermissionViewModel
  ) {
    //console.log('NotificationFrequencyConfiguration', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'notificationMaster',
      action: 'update',
      title: 'NotificationFrequencyConfiguration',
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('NotificationFrequencyConfiguration', id, formData, activityObj)
      .then(() => {
        //console.log('NotificationFrequencyConfiguration success');
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationFrequencyConfiguration Updated');
        return true;
      })
      .catch(error => {
        console.error('NotificationFrequencyConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'NotificationFrequencyConfiguration Update Failed',
          'Ok'
        );
        return false;
      });
  }

  deleteNotificationFrequencyConfiguration(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'NotificationFrequencyConfiguration',
      action: 'delete',
      title: 'NotificationFrequencyConfiguration',
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('NotificationFrequencyConfiguration', id, activityObj)
      .then(() => {
        //console.log('NotificationFrequencyConfiguration success');
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationFrequencyConfiguration Deleted');
        return true;
      })
      .catch(error => {
        console.error('NotificationFrequencyConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'NotificationFrequencyConfiguration Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //#endregion

  //#region ScheduleConfiguration
  getAllScheduleConfiguration() {
    this.backendService
      .getCollection('ScheduleConfiguration')
      .pipe(
        map((data: DocumentData[]) => {
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  async createScheduleConfiguration(formData: NotificationFrequencyConfigurationViewModel) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'ScheduleConfiguration',
      action: 'create',
      title: 'ScheduleConfiguration',
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('ScheduleConfiguration', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('ScheduleConfiguration added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('ScheduleConfiguration added');
        return true;
      })
      .catch(error => {
        console.error('ScheduleConfiguration addition error', error);
        this.toasterService.showToasterWithAction(
          'ScheduleConfiguration not able to add',
          'Ok'
        );
        return false;
      });
  }

  getScheduleConfiguration(id: string) {
    return this.backendService.getDocument('ScheduleConfiguration', id);
  }

  async updateScheduleConfiguration(
    id: string,
    formData: NotificationRecipientPermissionViewModel
  ) {
    //console.log('ScheduleConfiguration', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'notificationMaster',
      action: 'update',
      title: 'ScheduleConfiguration',
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('ScheduleConfiguration', id, formData, activityObj)
      .then(() => {
        //console.log('ScheduleConfiguration success');
        this.toasterService.closeLoader();
        this.toasterService.success('ScheduleConfiguration Updated');
        return true;
      })
      .catch(error => {
        console.error('ScheduleConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'ScheduleConfiguration Update Failed',
          'Ok'
        );
        return false;
      });
  }

  deleteScheduleConfiguration(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'ScheduleConfiguration',
      action: 'delete',
      title: 'ScheduleConfiguration',
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('ScheduleConfiguration', id, activityObj)
      .then(() => {
        //console.log('ScheduleConfiguration success');
        this.toasterService.closeLoader();
        this.toasterService.success('ScheduleConfiguration Deleted');
        return true;
      })
      .catch(error => {
        console.error('ScheduleConfiguration error', error);
        this.toasterService.showToasterWithAction(
          'ScheduleConfiguration Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //#endregion

  //#region NotificationHistory
  getAllNotificationHistory() {
    this.backendService.
      getCollection<NotificationHistoryViewModel>('notificationHistory', [where('userId', '==', this.authService.userSubject.getValue()?.uid)] )
      .pipe(
        tap((data) => {
          this.notificationInfosSubject.next(data as NotificationHistoryViewModel[]);
          let notificationHistoryData = data as NotificationHistoryViewModel[];

          notificationHistoryData.filter(notification => notification.isRaised === false && notification.channel === 'DashBoard').forEach((notification, index) => {
            setTimeout(() => {
              if (!this.displayedNotificationIds.has(notification.id)) {
                this.displayedNotificationIds.add(notification.id); // Mark this ID as displayed
                //raised dashboard alert
                this.toasterService.showNotificationMessage(notification.title);
                //update isRaised flag 
                this.backendService.updateSpecificKey('notificationHistory', notification.id, { isRaised: true });
              }
            }, index * 3000)

          });

          // Reset the flag after the last message has been shown
          setTimeout(() => {
          }, notificationHistoryData.length * 3000 + 10000); // Adjust the timeout to accommodate the last message duration
        })
      ).subscribe();
  }

  async createNotificationHistory(formData: NotificationHistoryViewModel) {
    this.removeProperty(formData, 'id');
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'notificationHistory',
      action: 'create',
      title: 'notificationHistory',
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('notificationHistory', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('NotificationHistory added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationHistory added');
        return true;
      })
      .catch(error => {
        console.error('NotificationHistory addition error', error);
        this.toasterService.showToasterWithAction(
          'NotificationHistory not able to add',
          'Ok'
        );
        return false;
      });
  }

  getNotificationHistory(id: string) {
    return this.backendService.getDocument('NotificationHistory', id);
  }

  async updateNotificationHistory(
    id: string,
    formData: NotificationHistoryViewModel
  ) {

    // this.removeProperty(formData, 'id');
    //console.log('NotificationHistory', formData);
    // this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationHistory',
      action: 'update',
      title: 'NotificationHistory',
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('notificationHistory', id, formData, activityObj)
      .then(() => {
        //console.log('NotificationHistory success');
        // this.toasterService.closeLoader();
        // this.toasterService.success('NotificationHistory Updated');
        return true;
      })
      .catch(error => {
        console.error('NotificationHistory error', error);
        // this.toasterService.showToasterWithAction(
        //   'NotificationHistory Update Failed',
        //   'Ok'
        // );
        return false;
      });
  }

  deleteNotificationHistory(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'NotificationHistory',
      action: 'delete',
      title: 'NotificationHistory',
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('NotificationHistory', id, activityObj)
      .then(() => {
        //console.log('NotificationHistory success');
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationHistory Deleted');
        return true;
      })
      .catch(error => {
        console.error('NotificationHistory error', error);
        this.toasterService.showToasterWithAction(
          'NotificationHistory Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //#endregion

  //#region NotificationContentMaster
  getAllNotificationContentMaster() {
    return this.backendService
      .getCollection<NotificationContentMaster>('notificationContentMaster')
      .pipe(
        map((data: NotificationContentMaster[]) => {
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  async createNotificationContentMaster(formData: NotificationContentMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'notificationContentMaster',
      action: 'create',
      title: formData.notificationTitle,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('notificationContentMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('notificationContentMaster added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('notificationContentMaster added');
        return true;
      })
      .catch(error => {
        console.error('notificationContentMaster addition error', error);
        this.toasterService.showToasterWithAction(
          'notificationContentMaster not able to add',
          'Ok'
        );
        return false;
      });
  }

  getNotificationContentMaster(id: string) {
    return this.backendService.getDocument('notificationContentMaster', id);
  }

  async updateNotificationContentMaster(
    id: string,
    formData: NotificationContentMaster
  ) {
    //console.log('notificationContentMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'notificationContentMaster',
      action: 'update',
      title: formData.notificationTitle,
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('notificationContentMaster', id, formData, activityObj)
      .then(() => {
        //console.log('notificationContentMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('notificationContentMaster Updated');
        return true;
      })
      .catch(error => {
        console.error('notificationContentMaster error', error);
        this.toasterService.showToasterWithAction(
          'notificationContentMaster Update Failed',
          'Ok'
        );
        return false;
      });
  }

  deleteNotificationContentMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'notificationContentMaster',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('notificationContentMaster', id, activityObj)
      .then(() => {
        //console.log('notificationContentMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('notificationContentMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('notificationContentMaster error', error);
        this.toasterService.showToasterWithAction(
          'notificationContentMaster Delete Failed',
          'Ok'
        );
        return false;
      });
  }
  //#endregion

  //notification information
  private notificationInfosSubject: BehaviorSubject<NotificationHistoryViewModel[]> = new BehaviorSubject<NotificationHistoryViewModel[]>([]);
  notificationInfos$: Observable<NotificationHistoryViewModel[]> = this.notificationInfosSubject.asObservable();


  //Notification Settings
  // private notificationPreviewSubject: BehaviorSubject<NotificationContentViewModel[]> = new BehaviorSubject<NotificationContentViewModel[]>([]);
  // notificationContents$: Observable<NotificationContentViewModel[]> = this.notificationPreviewSubject.asObservable();

  //notification settings
  // private notificationSettingSubject: BehaviorSubject<NotificationSettingViewModel[]> = new BehaviorSubject<NotificationSettingViewModel[]>([]);
  // notificationSettings$: Observable<NotificationSettingViewModel[]> = this.notificationSettingSubject.asObservable();

  //notification recipients
  // private notificationRecipientSubject: BehaviorSubject<NotificationRecipientViewModel[]> = new BehaviorSubject<NotificationRecipientViewModel[]>([]);
  // notificationRecipients$: Observable<NotificationRecipientViewModel[]> = this.notificationRecipientSubject.asObservable();

  //notification recipients
  // private userSubject: BehaviorSubject<UserInfo[]> = new BehaviorSubject<UserInfo[]>([]);
  // users$: Observable<UserInfo[]> = this.userSubject.asObservable();

  //notification recipients
  // private roleSubject: BehaviorSubject<RoleInfo[]> = new BehaviorSubject<RoleInfo[]>([]);
  // roles$: Observable<RoleInfo[]> = this.roleSubject.asObservable();

  private notificationRecipientMasterSubject: BehaviorSubject<NotificationRecipientMaster | undefined> = new BehaviorSubject<NotificationRecipientMaster | undefined>(undefined);
  notificationRecipientMaster$: Observable<NotificationRecipientMaster | undefined> = this.notificationRecipientMasterSubject.asObservable();

  // constructor() {
  //   this.setNotificationInfos(ELEMENT_DATA);
  //   this.setNotificationContents(NOTIFICATION_CONTENTS);
  //   this.setNotificationRecipients(NOTIFICATION_RECIPIENTS);
  //   this.setNotificationSettings(NOTIFICATION_SETTINGS_DATA);
  //   this.setUsers(USERS);
  //   this.setRoles(ROLES);
  // }

  private setNotificationInfos(notifications: NotificationHistoryViewModel[]) {
    this.notificationInfosSubject.next(notifications);
  }

  public markAllAsRead() {
    const notifications = this.notificationInfosSubject.getValue();
    notifications.forEach(notification => {
      notification.status = NotificationStatus.Read;
      this.updateNotificationHistory(notification.id, notification);
    });
    this.setNotificationInfos(notifications);
  }

  public markAsReadUnread(id: string, status: NotificationStatus) {
    const notifications = this.notificationInfosSubject.getValue();
    const updatedNotifications = notifications.map(notification => {
      // if (notification.id === id) {
      //   return { ...notification, status };
      // }
      if (id === notification.id) {
        notification.status = status;
        this.updateNotificationHistory(id, notification);
        notification.id = id;
      }
      return notification;
      // return { ...notification, status };;
    });
    this.setNotificationInfos(updatedNotifications);
  }

  getRelativeTime(date: Timestamp | Date): string {
    const now = new Date();
    const elapsed = now.getTime() - (date as Timestamp).toDate().getTime();

    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);

    if (years > 0) {
      return years === 1 ? '1 year ago' : `${years} years ago`;
    } else if (months > 0) {
      return months === 1 ? '1 month ago' : `${months} months ago`;
    } else if (days > 0) {
      return days === 1 ? '1 day ago' : `${days} days ago`;
    } else if (hours > 0) {
      return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    } else if (minutes > 0) {
      return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
    } else {
      return 'Just now';
    }
  }

  //#region NotificationRecipient
  getAllNotificationRecipient() {
    let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)] 
    this.backendService
      .getCollection('notificationRecipient',query)
      .pipe(
        map((data: DocumentData[]) => this.transformData(data))
      )
      .subscribe((data: NotificationRecipientMaster) => {
        this.notificationRecipientMasterSubject.next(data);
      });

    return this.notificationRecipientMaster$;
  }



  getAllNotificationRecipients(): Observable<NotificationRecipientMaster[]> {
    return this.backendService.getCollection<NotificationRecipientMaster>('notificationRecipient');
  }

  private transformData(data: DocumentData[]): NotificationRecipientMaster {
    const notificationRecipientUsers: NotificationRecipient[] = [];
    const notificationRecipientRoles: NotificationRecipient[] = [];
    let id = undefined;

    data.forEach(doc => {
      if (doc['notificationRecipientUsers']) {
        doc['notificationRecipientUsers'].forEach((recipient: NotificationRecipient) => {
          notificationRecipientUsers.push(recipient);
        })
      }
      if (doc['notificationRecipientRoles']) {
        doc['notificationRecipientRoles'].forEach((recipient: NotificationRecipient) => {
          notificationRecipientRoles.push(recipient);
        })
      }
      id = doc['id'];
    });

    return {
      id,
      notificationRecipientUsers,
      notificationRecipientRoles,
    };
  }

  async createNotificationRecipient(formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationRecipient',
      action: 'create',
      title: 'notification Recipient Added',
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('notificationRecipient', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('notification added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationRecipient added');
        this.getAllNotificationRecipient();
        return true;
      })
      .catch(error => {
        console.error('NotificationRecipient addition error', error);
        this.toasterService.showToasterWithAction(
          'NotificationRecipient not able to add',
          'Ok'
        );
        return false;
      });
  }

  getNotificationRecipient(id: string) {
    return this.backendService.getDocument('notificationRecipient', id);
  }

  async updateNotificationRecipient(
    id: string,
    formData: any
  ) {
    //console.log('notificationMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationRecipient',
      action: 'update',
      title: 'Notification Recipient Updated',
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('notificationRecipient', id, formData, activityObj)
      .then(() => {
        //console.log('notificationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationRecipient Updated');
        this.getAllNotificationRecipient();
        return true;
      })
      .catch(error => {
        console.error('NotificationRecipient error', error);
        this.toasterService.showToasterWithAction(
          'NotificationRecipient Update Failed',
          'Ok'
        );
        return false;
      });
  }

  deleteNotificationRecipient(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'NotificationRecipient',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('notificationRecipient', id, activityObj)
      .then(() => {
        //console.log('notificationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('notificationRecipient Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('notificationRecipient error', error);
        this.toasterService.showToasterWithAction(
          'notificationRecipient Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //#endregion

  //#region Notification Threshold
  async createNotificationThreshold(formData: NotificationThreshold) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationThreshold',
      action: 'create',
      title: 'NotificationThreshold Added',
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('notificationThreshold', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        //console.log('notification added successfully', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationThreshold added');
        return true;
      })
      .catch(error => {
        console.error('NotificationThreshold addition error', error);
        this.toasterService.showToasterWithAction(
          'NotificationThreshold not able to add',
          'Ok'
        );
        return false;
      });
  }

  getAllNotificationThreshold() {
    return this.backendService
      .getCollection('notificationThreshold')
      .pipe(
        map((data: DocumentData[]) => {
          return data;
          // return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  async updateNotificationThreshold(
    id: string,
    formData: NotificationThreshold
  ) {
    //console.log('notificationMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'NotificationThreshold',
      action: 'update',
      title: 'NotificationThreshold Updated',
      documentId: id,
    };
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('notificationThreshold', id, formData, activityObj)
      .then(() => {
        //console.log('notificationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('NotificationThreshold Updated');
        return true;
      })
      .catch(error => {
        console.error('NotificationThreshold error', error);
        this.toasterService.showToasterWithAction(
          'NotificationThreshold Update Failed',
          'Ok'
        );
        return false;
      });
  }
  //#endregion

  //get initials for the name
  getInitials(name: string): string {
    if (!name) return '';
    const nameParts = name.trim().split(' ');
    const initials = nameParts.map(part => part.charAt(0).toUpperCase());
    return initials.join('');
  }

  removeProperty(obj: any, property: string): void {
    delete obj[property];
  }

  getNotificationContentMasterById(notificationId: any, notificationChannel: NotificationChannel) {
    return this.backendService.getCollection<NotificationContentMaster>('notificationContentMaster', [where('notificationId', '==', notificationId), where('notificationType', '==', notificationChannel)]);
  }

  getAllNotificationContents() {
    return this.backendService.getCollection<NotificationContentMaster>('notificationContentMaster');
  }

  //#region Push Notification Service
  // Example methods to handle each part of the process
  private handleNotificationRecipient(): Observable<any> {
    return this.notificationRecipientMaster$.pipe(
      tap(data => console.log('notificationRecipient data:', data)),
      catchError(error => {
        console.error('Error in notificationRecipientMaster$', error);
        return of(null); // Return a fallback Observable
      })
    );
  }

  private handleNotificationContent(notificationEnum: NotificationEnum, notificationChannel: NotificationChannel): Observable<any> {
    return this.getNotificationContentMasterById(notificationEnum, notificationChannel).pipe(
      tap(data => console.log('notificationContents data:', data)),
      catchError(error => {
        console.error('Error in getNotificationContentMasterById$', error);
        return of(null); // Return a fallback Observable
      })
    );
  }

  private handleSchedule(referenceObj: any): Observable<Schedule[]> {
    return this.backendService.getCollection<Schedule>('schedule', [where('refId', '==', referenceObj.id)]).pipe(
      tap(data => console.log('scheduleInfos data:', data)),
      catchError(error => {
        console.error('Error in backendService.getCollection$', error);
        return of([]); // Return an empty array as fallback
      })
    );
  }

  // pushNotificationData(
  //   notificationEnum: string,
  //   moduleIcon: ModuleIcon,
  //   moduleNames: ModuleNames,
  //   referenceObj: any,
  //   notificationData: any
  // ) {
  //   console.log("start", this.processing$.value)
  //   // Check if another process is already running
  //   if (this.processing$.value) {
  //     console.warn('Processing already in progress');
  //     return; // Exit if already processing
  //   }

  //   // Set the processing flag to true
  //   this.processing$.next(true);
  //   console.log("Processing", this.processing$.value);

  //   combineLatest([
  //     this.getAllNotificationRecipients(),
  //     this.getAllNotificationContents(),
  //     this.roleUserAssociationService.roleUserAssociation$,
  //     this.getAllNotificationMaster(),
  //     this.getAllEmployees()
  //   ]).pipe(
  //     switchMap(([notificationRecipients, notificationContentMaster, userRolesAssociation, notificationMaster,employeeMaster]) => {
  //       // let userRolesAssociations: UserRoleAssociation[] = userRolesAssociation as UserRoleAssociation[];
  //       let userRolesAssociations: RoleUserAssociation[] = userRolesAssociation as RoleUserAssociation[];
  //       let notificationMasterData: NotificationMaster[] = notificationMaster as NotificationMaster[];
  //       let notificationId: string = "";
  //       notificationId = notificationMasterData.find(y => y.notificationName === notificationEnum)?.id || "";
  //       if (!notificationId) {
  //         console.warn('No notification found');
  //         this.processing$.next(false);
  //         return of(null);
  //       }
  //       if (!notificationRecipients) {
  //         console.warn('No notification recipient found');
  //         this.processing$.next(false);
  //         return of(null); // Early exit if no recipient
  //       }

  //       const notificationContent = notificationContentMaster.find(
  //         x => x.notificationId === notificationId
  //         // && x.notificationType === notificationChannel
  //       );
  //       console.log("Processing1", this.processing$.value);
  //       console.log("notificationContent", notificationContent);
  //       if (!notificationContent) {
  //         console.warn('No notification contents found');
  //         this.processing$.next(false);
  //         return of(null); // Early exit if no contents
  //       }

  //       const userIds = new Set<string>();
  //       const channelTypeWithUserId = new Set<any>();
  //       let recipientRoles: any = [];
  //       notificationRecipients.forEach(notificationRecipient => {
  //         // Extract roles and users
  //         recipientRoles = notificationRecipient.notificationRecipientRoles
  //           .filter(role => role.notificationId === notificationId)
  //           .map(role =>
  //           ({
  //             roleId: role.userIdOrRoleId,
  //             allowDashboard: role.allowDashboard,
  //             allowSMS: role.allowSMS,
  //             allowEmail: role.allowEmail,
  //             allowWhatsApp: role.allowWhatsApp

  //           }));

  //         const recipientUsers = notificationRecipient.notificationRecipientUsers
  //           .filter(user => user.notificationId === notificationId)
  //           .map(user =>
  //           ({
  //             userId: user.userIdOrRoleId,
  //             allowDashboard: user.allowDashboard,
  //             allowSMS: user.allowSMS,
  //             allowEmail: user.allowEmail,
  //             allowWhatsApp: user.allowWhatsApp
  //           }));

  //         console.log('recipientRoles:', recipientRoles);
  //         console.log('recipientUsers:', recipientUsers);

  //         recipientUsers.forEach(user => userIds.add(user.userId));
  //         recipientUsers.forEach(channel => {
  //           const Type: string[] = [];
  //           if (channel.allowDashboard === true) Type.push("DashBoard");
  //           if (channel.allowSMS === true) Type.push("SMS");
  //           if (channel.allowEmail === true) Type.push("Email");
  //           if (channel.allowWhatsApp === true) Type.push("WhatsApp");

  //           channelTypeWithUserId.add({ userId: channel.userId, Type: Type })
  //         });

  //       });
  //       // const userRoles = userRolesAssociations.filter(x => recipientRoles.includes(x.RoleID))
  //       //           .map(ura =>({userId:ura.UserID,roleId:ura.RoleID}));
  //       const userRoles = userRolesAssociations.filter(x => recipientRoles.some((y: any) => y.roleId === x.RoleID))
  //         .map(ura => ({ userId: ura.UserID, roleId: ura.RoleID }));
  //       console.log("userRoles", userRoles)
  //       userRoles.forEach(user => userIds.add(user.userId));

  //       recipientRoles.forEach((channel: any) => {
  //         userRoles.forEach(ur => {
  //           const Type: string[] = [];
  //           if (channel.allowDashboard === true) Type.push("DashBoard");
  //           if (channel.allowSMS === true) Type.push("SMS");
  //           if (channel.allowEmail === true) Type.push("Email");
  //           if (channel.allowWhatsApp === true) Type.push("WhatsApp");

  //           channelTypeWithUserId.add({ userId: ur.userId, Type: Type })


  //         })

  //       });


  //       console.log("channelWithUserId", channelTypeWithUserId)

  //       const mergedResult = Array.from(channelTypeWithUserId).reduce((acc, { userId, Type }) => {
  //         const existing = acc.find((item: any) => item.userId === userId);
  //         if (existing) {
  //           existing.Type = Array.from(new Set([...existing.Type, ...Type]));
  //         }
  //         else {
  //           acc.push({ userId, Type: Array.from(new Set(Type)) });
  //         }
  //         return acc;
  //       }, []);

  //       console.log(mergedResult);




  //       //static id to check for notification for personal user
  //       // userIds.add('LljxGsqgT9Oc8LpaI58CUPlVK0i1');      

  //       if (userIds.size > 0 && !this.notificationSend ) {
  //         this.notificationSend = true
  //         console.log("Processing2", this.processing$.value);
  //         // Ensure createNotificationHistories returns an observable
  //         // notificationId =notificationMasterData.find(y=>y.notificationName === notificationEnum)?.id||"";
  //         return this.createNotificationHistories(Array.from(mergedResult), notificationContent, moduleIcon, moduleNames, notificationData, notificationEnum,employeeMaster);
  //       } else {
  //         this.processing$.next(false);
  //         return of(null); // Return an observable emitting null if no users
  //       }
  //     }),
  //     catchError(err => {
  //       console.error('Error in pushNotificationData:', err);
  //       this.processing$.next(false);
  //       return of(null); // Handle errors gracefully
  //     }),
  //     take(1) // Complete the observable after one emission
  //   ).subscribe({
  //     next: () => {
  //       console.log('Notifications processed successfully');
  //       // Reset the processing flag
  //       this.processing$.next(false);
  //     },
  //     error: err => {
  //       console.error('Error processing notifications', err);
  //       // Reset the processing flag
  //       this.processing$.next(false);
  //     }
  //   });
  // }

  pushNotificationData(
    notificationEnum: string,
    moduleIcon: ModuleIcon,
    moduleNames: ModuleNames,
    referenceObj: any,
    notificationData: any
  ) {
    console.log("start", this.processing$.value);
  
    // Check if another process is already running
    if (this.processing$.value) {
      console.warn('Processing already in progress');
      return; // Exit if already processing
    }
  
    // Set the processing flag to true
    this.processing$.next(true);
    console.log("Processing", this.processing$.value);
  
    combineLatest([
      this.getAllNotificationRecipients(),
      this.getAllNotificationContents(),
      this.roleUserAssociationService.roleUserAssociation$,
      this.getAllNotificationMaster(),
      this.getAllEmployees()
    ]).pipe(
      switchMap(([notificationRecipients, notificationContentMaster, userRolesAssociation, notificationMaster, employeeMaster]) => {
        let userRolesAssociations: RoleUserAssociation[] = userRolesAssociation as RoleUserAssociation[];
        let notificationMasterData: NotificationMaster[] = notificationMaster as NotificationMaster[];
        let notificationId = notificationMasterData.find(y => y.notificationName === notificationEnum)?.id || "";
  
        if (!notificationId) {
          console.warn('No notification found');
          return of(null); // Early exit if no notification found
        }
  
        if (!notificationRecipients) {
          console.warn('No notification recipient found');
          return of(null); // Early exit if no recipient
        }
  
        const notificationContent = notificationContentMaster.find(x => x.notificationId === notificationId);
        if (!notificationContent) {
          console.warn('No notification contents found');
          return of(null); // Early exit if no content found
        }
  
        // Collect user roles and notification types
        const userIds = new Set<string>();
        const channelTypeWithUserId = new Set<any>();
        let recipientRoles: any[] = [];
  
        notificationRecipients.forEach(notificationRecipient => {
          // Extract roles and users
          recipientRoles = notificationRecipient.notificationRecipientRoles
            .filter(role => role.notificationId === notificationId)
            .map(role => ({
              roleId: role.userIdOrRoleId,
              allowDashboard: role.allowDashboard,
              allowSMS: role.allowSMS,
              allowEmail: role.allowEmail,
              allowWhatsApp: role.allowWhatsApp
            }));
  
          const recipientUsers = notificationRecipient.notificationRecipientUsers
            .filter(user => user.notificationId === notificationId)
            .map(user => ({
              userId: user.userIdOrRoleId,
              allowDashboard: user.allowDashboard,
              allowSMS: user.allowSMS,
              allowEmail: user.allowEmail,
              allowWhatsApp: user.allowWhatsApp
            }));
  
          recipientUsers.forEach(user => userIds.add(user.userId));
          recipientUsers.forEach(channel => {
            const Type: string[] = [];
            if (channel.allowDashboard) Type.push("DashBoard");
            if (channel.allowSMS) Type.push("SMS");
            if (channel.allowEmail) Type.push("Email");
            if (channel.allowWhatsApp) Type.push("WhatsApp");
  
            channelTypeWithUserId.add({ userId: channel.userId, Type });
          });
        });
  
        // Get user roles and map to user IDs
        const userRoles = userRolesAssociations.filter(x =>
          recipientRoles.some((y: any) => y.roleId === x.roleId)
        ).map(ura => ({ userId: ura.userId, roleId: ura.roleId }));
  
        userRoles.forEach(user => userIds.add(user.userId));
  
        // Merge user types (Dashboard, SMS, WhatsApp, etc.)
        recipientRoles.forEach((channel: any) => {
          userRoles.forEach(ur => {
            const Type: string[] = [];
            if (channel.allowDashboard) Type.push("DashBoard");
            if (channel.allowSMS) Type.push("SMS");
            if (channel.allowEmail) Type.push("Email");
            if (channel.allowWhatsApp) Type.push("WhatsApp");
  
            channelTypeWithUserId.add({ userId: ur.userId, Type });
          });
        });
  
        // Merge all channel types and user IDs
        const mergedResult = Array.from(channelTypeWithUserId).reduce((acc, { userId, Type }) => {
          const existing = acc.find((item: any) => item.userId === userId);
          if (existing) {
            existing.Type = Array.from(new Set([...existing.Type, ...Type])); // Avoid duplicate types
          } else {
            acc.push({ userId, Type: Array.from(new Set(Type)) });
          }
          return acc;
        }, []);
  
        console.log("mergedResult", mergedResult);
  
        // Proceed if users are found
        if (userIds.size > 0 && !this.notificationSend) {
          this.notificationSend = true; // Prevent concurrent notifications
          console.log("Processing2", this.processing$.value);
  
          return this.createNotificationHistories(
            Array.from(mergedResult),
            notificationContent,
            moduleIcon,
            moduleNames,
            notificationData,
            notificationEnum,
            employeeMaster
          );
        } else {
          console.warn('No valid users to notify');
          return of(null); // Exit if no valid users
        }
      }),
      catchError(err => {
        console.error('Error in pushNotificationData:', err);
        return of(null); // Handle error gracefully
      }),
      take(1) // Complete the observable after one emission
    ).subscribe({
      next: () => {
        console.log('Notifications processed successfully');
      },
      error: err => {
        console.error('Error processing notifications', err);
      },
      complete: () => {
        // Ensure flags are reset after completion or error
        this.processing$.next(false);
        this.notificationSend = false;
        console.log('Processing complete');
      }
    });
  }
  

  private createNotificationHistories(
    recipients: any,
    notificationContent: NotificationContentMaster,
    moduleIcon: ModuleIcon,
    moduleName: string,
    notificationData: any,
    notificationName: any,
    employeeMaster:any
  ): Observable<void> {
    recipients.forEach((recipient: any) => {
      const userId = recipient.userId;
      const empdata=employeeMaster.find((emp:any)=>emp.uid===userId);
      let emailId=""; let operatorName="";let  contactNumber=0;
      if(empdata){
       emailId = empdata.emailId!=undefined ? empdata.emailId:"";
       operatorName = empdata.name!=undefined ? empdata.name:"";
       contactNumber=empdata.contactNumber1!=undefined?empdata.contactNumber1:0;
      }
      const types = recipient.Type;
      types.forEach((channelType: any) => {
        let [title, msg] = ["", ""];
        let dashTitle = "", fullMsg = "";
        [title, msg] = this.createMsgData(notificationName, notificationData, channelType,operatorName)
        if (channelType === "DashBoard"||channelType==="Email"||channelType==="WhatsApp" ||channelType==="SMS") {
          dashTitle = title;
          fullMsg = msg;
        } else {
          title = notificationContent.notificationTitle;
          fullMsg = notificationContent.notificationMessage;
        }
        const notificationHistoryViewModel: NotificationHistoryViewModel = {
          id: '',
          notificationId: notificationContent.notificationId,
          moduleName: moduleName,
          moduleIcon: moduleIcon,
          title: title,
          triggeredDate: new Date(),
          description: notificationContent.notificationTitle,
          fullMessage: fullMsg,
          priority: 'High',
          status: NotificationStatus.New,
          channel: channelType,
          // roleId: isRole ? recipient : '',
          userId: userId,
          emailId:emailId,
          refDocId: notificationData.id != undefined ? notificationData.id : '',
          isRaised: false,
          isFailed: false,
          failureReason: '',
          contactNumber: contactNumber

        };
        this.createNotificationHistory(notificationHistoryViewModel);

      })
    });
    this.processing$.next(false);
    this.getAllNotificationHistory();
    return of();
  }

//for whatsApp msg saved in json format and for the email,dashboard  html format i.e 
//in  fullMessage field in notificationHistory Collection
  createMsgData(NotificationName: string, data: any, channelType: string,operatorName:any) {
    let title = ""; let Msg:any = "";
    switch (NotificationName) {
      case "Trip start alert":
        switch (channelType) {
          case "DashBoard":
            title = 'Trip Started :' + data.title;
            Msg = `<div style='font-family: Arial, sans-serif; color: #333;'> 
   <p> Trip <strong>${data.tripId}</strong> (<strong>${data.title}</strong>) has started on <strong>${data.date}</strong> at <strong>${data.time}</strong>. </p> 
   <ul style="list-style-type: none; padding: 0;">  
   <li style="display: flex; align-items: center; margin-bottom: 10px;"> 
   <span style="font-weight: bold;">Vehicle:</span>    
   <img src="${data.vehicleProfilePic}"     alt="Vehicle Profile Pic" width=" 50px"  style="width: 50px; height: 50px; margin-right: 5px; border-radius: 50%;">  
   <span style="font-size: 16px; color: black;"> ${data.vehicleLicencePlate}</span>  
   <span style="font-size: 12px; color: gray; margin-left: 5px;">${data.vehicleMakeModel}</span>
   </li>
   <li style="display: flex; align-items: center;"> 
   <span style="font-weight: bold;">Driver:</span>  
   <img src="${data.driverProfilePic}" alt="Driver Profile Pic" width=" 50px" style="width: 50px; height: auto; margin-right: 5px; border-radius: 50%;"> 
   <span style="font-size: 16px; color: black;">${data.driverName}</span>   
   <span style="font-size: 12px; color: gray; margin-left: 5px;">${data.driverContact}</span> 
   </li> 
   </ul>
   </div> `
            break;
          case "Email":
            title = 'Trip Started :' + data.title;
            Msg = `<p>Dear ${operatorName},</p> 
            <p>We wanted to inform you that Trip <strong>${data.tripId}</strong>
             titled <strong>"${data.title}"</strong> has officially started on <strong>${data.date}</strong>
             at <strong> ${data.time}</strong>.</p>
             <h3>Below are the details:</h3> 
             <h4><strong>Trip Details:</strong></h4>
             <p>Trip Start Location: ${data.tripOrigin}</p>  
             <h4><strong>Vehicle Details:</strong></h4>
             <p>License Plate: ${data.vehicleLicencePlate}</p>  
             <p>Make & Model: ${data.vehicleMakeModel}</p>         
             <h4><strong>Driver Details:</strong></h4>
             <p>Name: ${data.driverName}</p>
             <p>Contact: ${data.driverContact}</p>
             <p>Best regards,</p>             
             <p>Fleetsaathi</p> `

            break;
            case "WhatsApp":
              title = 'Trip Started :' + data.title;
              const msgJson=[{"TripDate":`${data.date}`},
                             {"TripTime": `${data.time}`},
                             { "TripId":`${data.tripId}`},
                             { "Title":`${data.title}`},
                              {"vehicleLicencePlate":`${data.vehicleLicencePlate}`},
                              {"vehicleMakeModel":`${data.vehicleMakeModel}`},
                              {"driverName":`${data.driverName}`},
                              {"driverContact":`${data.driverContact}`}
                            ];
              Msg=msgJson;
              // Msg =`Trip Alert:
              //  Trip Started on *${data.date}* at *${data.time}*.               
              // *Trip ID:* ${data.tripId}
              // *Title  :* ${data.title}
              // *Vehicle:* ${data.vehicleLicencePlate} ,${data.vehicleMakeModel}
              // *Driver :*${data.driverName} ,${data.driverContact}`                     
              break;
              // case "SMS":
              //   title = 'Trip Started :' + data.title;
              //   Msg = `Trip <strong>${data.tripId} </strong> (<strong> ${data.title} </strong>) has Started on <strong>${data.Date}</strong> at <strong>${data.Time}</strong>. 🚛 
              //   <ul style="list-style-type: none; padding: 0;">                
              //    <li><strong>Vehicle:</strong> 
              //    <span style="font-size: 16px; color: black;"> ${data.vehicleLicencePlate}</span>  
              //    <span style="font-size: 12px; color: gray; margin-left: 5px;">${data.vehicleMakeModel}</span></li>
              //    <li><strong>Driver:</strong> 
              //    <span style="font-size: 16px; color: black;">${data.driverName}</span>   
              //    <span style="font-size: 12px; color: gray; margin-left: 5px;">${data.driverContact}</span>
              //    </li> </ul>`
                
              //   break;
        }
        break;
      case "Trip completion alert":
        title = 'Trip Completed :' + data.title;
        break;
      case "Triptremination alert":
        title = 'Trip Terminated :' + data.title;
        break;



    }
    return [title, Msg];
  }

  checkNotificationSendRights(): Observable<any[]> {
    combineLatest([
      this.getAllNotificationRecipients(),
      this.roleUserAssociationService.roleUserAssociation$,
      this.getAllNotificationMaster()
    ]).pipe(
      switchMap(([notificationRecipients, userRolesAssociation, notificationMaster]) => {
        const userRolesAssociations = userRolesAssociation as RoleUserAssociation[];
        let notificationMasterData: NotificationMaster[] = notificationMaster as NotificationMaster[];
        if (!notificationRecipients) {
          console.warn('No notification recipient found');
        }
        const channelTypeWithUserId = new Set<any>();
        let recipientRoles: any = [];
        notificationRecipients.forEach(notificationRecipient => {
          // Extract recipient roles
          recipientRoles = notificationRecipient.notificationRecipientRoles.map(role => ({
            notificationId: role.notificationId,
            roleId: role.userIdOrRoleId,
            allowDashboard: role.allowDashboard,
            allowSMS: role.allowSMS,
            allowEmail: role.allowEmail,
            allowWhatsApp: role.allowWhatsApp
          }));

          // Extract recipient users
          const recipientUsers = notificationRecipient.notificationRecipientUsers.map(user => ({
            notificationId: user.notificationId,
            userId: user.userIdOrRoleId,
            allowDashboard: user.allowDashboard,
            allowSMS: user.allowSMS,
            allowEmail: user.allowEmail,
            allowWhatsApp: user.allowWhatsApp
          }));

          // Process recipient users
          recipientUsers.forEach(channel => {
            const Type: string[] = [];
            if (channel.allowDashboard === true) Type.push("DashBoard");
            if (channel.allowSMS === true) Type.push("SMS");
            if (channel.allowEmail === true) Type.push("Email");
            if (channel.allowWhatsApp === true) Type.push("WhatsApp");
            channelTypeWithUserId.add({ notificationId: channel.notificationId, userId: channel.userId, Type: Type });
          });
        });

        // Filter and map user roles
        const userRoles = userRolesAssociations.filter(roleAssoc =>
          recipientRoles.some((role: any) => role.roleId === roleAssoc.roleId)
        ).map(ura => ({ userId: ura.userId, roleId: ura.roleId }));

        // Combine user roles with their permissions
        userRoles.forEach(ur => {
          recipientRoles.forEach((channel: any) => {
            const Type: string[] = [];
            if (channel.allowDashboard === true) Type.push("DashBoard");
            if (channel.allowSMS === true) Type.push("SMS");
            if (channel.allowEmail === true) Type.push("Email");
            if (channel.allowWhatsApp === true) Type.push("WhatsApp");


            channelTypeWithUserId.add({ notificationId: channel.notificationId, userId: ur.userId, Type: Type });
          });
        });

        // Merge results
        const mergedResult = Array.from(channelTypeWithUserId).reduce((acc, { userId, Type }) => {
          const existing = acc.find((item: any) => item.userId === userId);
          if (existing) {
            existing.Type = Array.from(new Set([...existing.Type, ...Type]));
          }
          else {
            acc.push({ userId, Type: Array.from(new Set(Type)) });
          }
          return acc;
        }, []);

        console.log(mergedResult);
        //const mergedResult = this.mergeChannelTypes(channelTypeWithUserId);
        this.notificationRights$.next(mergedResult);
        return of(mergedResult)
      })
    ).subscribe();

    return this.notificationRights$;
  }


  //#endregion

}

//#region DBContext models
export interface NotificationMaster {
  id: string;
  moduleId: string;
  notificationName: string;
}

export interface NotificationRecipient {
  userIdOrRoleId: string;
  userOrRole: string;
  notificationId: string;
  allowDashboard: boolean;
  allowEmail: boolean;
  allowSMS: boolean;
  allowWhatsApp: boolean;
}

export interface NotificationThreshold {
  usageThreshold: number;
  alertNumber: string;
  sendAlert: boolean;
  notificationType: string;
}

export interface NotificationRecipientMaster {
  id: string | undefined;
  notificationRecipientUsers: NotificationRecipient[];
  notificationRecipientRoles: NotificationRecipient[];
}

export interface RoleUserAssociation {
  roleId: string;
  userId: string;
}
//#endregion
