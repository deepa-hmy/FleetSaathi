import { Injectable } from '@angular/core';
import { UserProfile } from '@angular/fire/auth';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable, firstValueFrom, map } from 'rxjs';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { UserProfileService } from '../user-profile/user-profile.service';
import { AnyCatcher } from 'rxjs/internal/AnyCatcher';

@Injectable({
  providedIn: 'root',
})
export class EmployeeMasterService {
  employeeDepartment$: Observable<DocumentData[]>;
  employeeDesignation$: Observable<DocumentData[]>;
  employeeIssueAuthority$: Observable<DocumentData[]>;
  vehicleClass$: Observable<DocumentData[]>;
  employeeMaster$: Observable<DocumentData[]>;
  vehicleClassForImport$: Observable<DocumentData[]>;
  constructor(
    public authService: AuthService,
    public backendService: BackendService,
    public toasterService: ToasterService,
    private profileService: UserProfileService
  ) {
    this.getEmployeeDepartment();
    this.getEmployeeDesignation();
    this.getVehicleClass();
    this.getEmployeeIssueAuthority();
  }

  // vehicleClass
  /**
   * Gets the data for vehicle class
   * @returns Observable of documents
   *
   * */
  getVehicleClass() {
    this.vehicleClass$ = this.backendService.getCollection('vehicleClass').pipe(
      map((data: DocumentData[]) => {
        return data.sort((a, b) => a?.['value']?.localeCompare(b?.['value']));
      })
    );
  }

  getVehicleClassForImport() {
   return this.vehicleClassForImport$ = this.backendService.getCollection('vehicleClass')
   
  }
 

  // employeeIssueAuthority
  /**
   * Gets the data for employee issuing authority
   * @returns Observable of documents
   *
   * */
  getEmployeeIssueAuthority() {
    this.employeeIssueAuthority$ = this.backendService
      .getCollection('employeeIssueAuthority')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  // employeeDepartment
  /**
   * Gets the data for employee departments
   * @returns Observable of documents
   *
   * */
  getEmployeeDepartment() {
    this.employeeDepartment$ = this.backendService
      .getCollection('employeeDepartment')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
      return this.employeeDepartment$;
  }

  // employeeDesignation
  /**
   * Gets the data for employee designation
   * @returns Observable of documents
   *
   * */
  getEmployeeDesignation() {
    this.employeeDesignation$ = this.backendService
      .getCollection('employeeDesignation')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
      return this.employeeDesignation$;
  }


  // create employeeMaster
  /**
   * Creates a new employee master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createEmployeeMaster(formData: any) {
    const obj: UserProfile = {
      email: formData.emailId,
      fullName: formData.name,
      mobile: formData.contactNumber1,
      role: 'Manager',
      status: false,
      empId: '',
      type: formData.type,
      AID : localStorage.getItem('AID')
    };

    console.log("obj",obj);
    

    this.toasterService.showLoader('Creating...');
      const activityObj = {
        module: 'master',
        page: 'employee',
        action: 'create',
        title: formData.name,
      };

      // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      //   'employeeMaster',
      //   'name',
      //   formData.name
      // );

      // //check if duplicate employee/driver name exists
      // if (nameExists) {
      //   this.toasterService.showToasterWithAction(
      //     formData.type === 'employee'
      //       ? 'Employee Creation Failed: Duplicate Name'
      //       : 'Driver Creation Failed: Duplicate Name',
      //     'Ok'
      //   );
      //   return false;
      // }

      // if(formData.employeeCode!==null||undefined){
      //   //check if duplicate employee code exists
      //   const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
      //     'employeeMaster',
      //     'employeeCode',
      //     formData.employeeCode
      //   );
      //   if (codeExists) {
      //     this.toasterService.showToasterWithAction(
      //       formData.type === 'employee'
      //       ? 'Employee Creation Failed: Duplicate Employee Code'
      //       : 'Driver Creation Failed: Duplicate Driver Code',
      //       'Ok'
      //     );
      //     return false;
      //   }
      // }

      // //check if duplicate driver licence number exists
      // if (formData.type === 'driver') {
      //   const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
      //     'employeeMaster',
      //     'licenceNo',
      //     formData.licenceNo
      //   );
      //   if (codeExists) {
      //     this.toasterService.showToasterWithAction(
      //       'Driver Creation Failed: Duplicate Licence Number',
      //       'Ok'
      //     );
      //     return false;
      //   }
      // }

      // Check if the user already exists
      const userExists = await this.backendService.checkUserExists(formData.emailId);
      console.log("userExists",userExists);

      if (userExists) {
        formData['uid'] = null;
        formData.createLoginAccount = false;
         this.toasterService.showToasterWithAction('User with this email already exists', 'Ok');
      } else {
        if (formData.createLoginAccount) {
            let userData = await this.profileService.createUserProfile(<UserProfile>obj)
            console.log("userData",userData);
            
           // .then(async (data)=>{
           //   console.log("updatedUser data",data);
           //   console.log("updatedUser",formData.emailId);
           //   // await new Promise(resolve => setTimeout(resolve, 10000)); // 2 seconds delay
           //   updatedUser= await this.backendService.checkUserExists(formData.emailId);
           //   console.log("updatedUser formdata",formData);
           //   console.log("updatedUser",updatedUser);
             console.log("userData id",userData.user.uid);
             formData['uid'] = userData.user.uid;
           //   formData['uid'] = updatedUser?.id || null;
   
           // })
        }
      }
      // console.log("let updatedUser", updatedUser, updatedUser.id);
      console.log("formdata",formData);
      let accessCode=formData.accessCode;
      let isUnmapedDeviceId=formData.isUnmapedDeviceId??false;
      let accessCodeId=formData.accessCodeId??null;
      delete formData?.accessCode;
      delete formData?.deviceId;
      delete formData?.isUnmapedDeviceId;
      delete formData?.accessCodeId;
      // formData['userId'] = updatedUser.id;
      await this.backendService.addDocumentNew('employeeMaster', formData, activityObj);
      if(accessCode!== null && formData?.isGeneratedAccessCode === true && formData?.uid !== null ){
        const accountId = localStorage.getItem('AID');
        const accessCodeForm={
          AID:accountId,
          accessCode:accessCode,
          codeType:'PERSISTANT',
          type:'OWNED',
          deviceId:null,
          uid:formData?.uid,
          tripId:null
        }
       //generate access code
       await this.backendService.generateAccessCode('accessCode',accessCodeForm);
       if(isUnmapedDeviceId===true && accessCodeId!=null){
       await this.backendService.updateSpecificKey('accessCode',accessCodeId,{deviceId:null});
       }
    }

      this.toasterService.closeLoader();
      this.toasterService.success('Employee Master Created');
      return true;
  }

  //get employeeMaster
  /**
   * Gets the data for employee master
   * @returns Observable of employee
   * */
  // getAllEmployeeMaster(type?:string) {
  //   if(type=='Active'){
  //     let query = [where('status','==','Active'),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),orderBy('name','asc')]
  //     this.employeeMaster$ = this.backendService.getCollection('employeeMaster',query);
  //   }
  //   else if(type=='employee' ){
  //     let query = [where('status','==','Active'),where('type','==','employee'),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),orderBy('name','asc')]
  //     this.employeeMaster$ = this.backendService.getCollection('employeeMaster',query);
  //   }
  //   else if(type=='driver' ){
  //     let query = [where('status','==','Active'),where('type','==','driver'),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),orderBy('name','asc')]
  //     this.employeeMaster$ = this.backendService.getCollection('employeeMaster',query);
  //   }
  //   else{
  //   let query = [where('status','in',['Active','Inactive']),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),orderBy('name','asc')]
  //   this.employeeMaster$ = this.backendService.getCollection('employeeMaster',query); 
  //   }
  // return this.employeeMaster$;
  // }

  getAllEmployeeMaster(status?: string, type?: string) {
    try {
      const queries = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
        orderBy("name", "asc"),
      ];
  
      if (status === 'Active') {
        queries.push(where('status', '==', 'Active'));
      } else if (status === 'both') {
        queries.push(where('status', 'in', ['Active', 'Inactive']));
      }
  
      if (type) {
        queries.push(where('type', '==', type));
      }
  
      this.employeeMaster$ = this.backendService.getCollection('employeeMaster', queries);
      return this.employeeMaster$;
  
    } catch (error) {
      console.error("Error fetching employee master data:", error);
      throw error;
    }
  }
  

  // get employeeMaster
  /**
   * Gets the data for a employee master
   * @param id - The id of the employee
   * @returns Observable of employee
   * */
  getEmployeeMaster(id: string) {
    return this.backendService.getDocument('employeeMaster', id);
  }

  //update employeeMaster
  /**
   * Updates an existing employee master
   * @param id - The id of employee to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  async updateEmployeeMaster(id: string, formData: any,newactivityObjData:any,currentactivityObjData:any) {
    console.log('updateEmployeeMaster', formData, id,newactivityObjData,currentactivityObjData);
    console.log('newactivityObjData', newactivityObjData);
    console.log('currentactivityObjData',currentactivityObjData);
    let activityCompareData = {
      newactivityObjData:newactivityObjData,
      currentactivityObjData:currentactivityObjData
    }
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'employee',
      action: 'update',
      title: formData.name,
      documentId: id,
    };
    
    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'employeeMaster',
    //   'name',
    //   formData.name,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     formData.type === 'employee'
    //       ? 'Employee Updation Failed: Duplicate Name'
    //       : 'Driver Updation Failed: Duplicate Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    // //check if duplicate employee code exists
    // const codeExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'employeeMaster',
    //   'employeeCode',
    //   formData.employeeCode,
    //   id
    // );
    // if (codeExists) {
    //   this.toasterService.showToasterWithAction(
    //     formData.type === 'employee'
    //       ? 'Employee Updation Failed: Duplicate Employee Code'
    //       : 'Driver Updation Failed: Duplicate Driver Code',
    //     'Ok'
    //   );
    //   return false;
    // }

    //check if duplicate lincense number exists
    // if (formData.type === 'driver') {
    //   const codeExists = await this.backendService.checkUniqueKeyWhileEdit(
    //     'employeeMaster',
    //     'licenceNo',
    //     formData.licenceNo,
    //     id
    //   );
    //   if (codeExists) {
    //     this.toasterService.showToasterWithAction(
    //       'Driver Updation Failed: Duplicate Licence Number',
    //       'Ok'
    //     );
    //     return false;
    //   }
    // }

    const obj: UserProfile = {
      email: formData?.emailId,
      fullName: formData?.name,
      mobile: formData?.contactNumber1,
      role: 'Manager',
      status: false,
      empId: '',
      type: formData.type,
      AID : localStorage.getItem('AID')
    };

    console.log("obj",obj);
      if (currentactivityObjData?.createLoginAccount == false && formData?.createLoginAccount == true) {
          let userData = await this.profileService.createUserProfile(<UserProfile>obj)
          console.log("userData",userData);
          console.log("userData id",userData.user.uid);
          formData['uid'] = userData.user.uid;
        }
      let accessCode=formData.accessCode;
      let isUnmapedDeviceId=formData.isUnmapedDeviceId??false;
      let accessCodeId=formData.accessCodeId??null;
      delete formData?.accessCode;
      delete formData?.deviceId;
      delete formData?.isUnmapedDeviceId;
      delete formData?.accessCodeId;
        if(formData?.accessCode!== null && formData?.isGeneratedAccessCode === true && formData?.uid !== null ){
          // await this.backendService.updateSpecificKey('users',formData?.uid,{accessCode:formData.accessCode});
          if(accessCode!== null && formData?.isGeneratedAccessCode === true && formData?.uid !== null ){
            const accountId = localStorage.getItem('AID');
            const accessCodeForm={
              AID:accountId,
              accessCode:accessCode,
              codeType:'PERSISTANT',
              type:'OWNED',
              deviceId:null,
              uid:formData?.uid,
              tripId:null
            }
           //generate access code
           await this.backendService.generateAccessCode('accessCode',accessCodeForm);
           if(isUnmapedDeviceId===true && accessCodeId!=null){
            await this.backendService.updateSpecificKey('accessCode',accessCodeId,{deviceId:null});
            }
        }
        }
    return this.backendService
      .updateDocumentNew('employeeMaster', id, formData, activityObj,activityCompareData)
      .then(() => {        
        console.log('updateEmployeeMaster success');       
        this.toasterService.closeLoader();
        this.toasterService.success('Employee Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateEmployeeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Emmployee Master Update Failed',
          'Ok'
        );
        return false;
      });
  }
  
  async deleteEmployeeMasterWithFlag(id: string, formData: any) {
    formData['status']='Delete'
    console.log('updateEmployeeMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'employee',
      action: 'delete',
      title: formData.name,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('employeeMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateEmployeeMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Employee Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateEmployeeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Emmployee Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete employeeMaster
  /**
   * Deletes an existing employee master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteEmployeeMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'employee',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('employeeMaster', id, activityObj)
      .then(() => {
        console.log('deleteEmployeeMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Employee Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteLocationMaster error', error);
        this.toasterService.showToasterWithAction(
          'Employee Master Delete Failed',
          'Ok'
        );
        return false;
      });
  }
  getEmployeeMasterByUserId() { 

    const queries = [where('uid', '==',this.authService.userSubject.getValue()?.uid)];
    return this.backendService.getCollection('employeeMaster', queries);
  
  }


  async getUniqueAccessCode(type:any): Promise<number> {
    let isUnique: boolean = false;
    let accessCode!: number;
  
    while (!isUnique) {
      if (type === 'PERSISTANT') {
        accessCode = Math.floor(100000 + Math.random() * 400001); 
        // 100000 → 500000
      } else {
        accessCode = Math.floor(500001 + Math.random() * 499999); 
        // 500001 → 999999
      }     
      const queries = [
        where("accessCode", "==", accessCode)
      ];
  
      const users = await firstValueFrom(
        this.backendService.getCollection('accessCode', queries)
      );
  
      if (!users || users.length === 0) {
        isUnique = true;
      }
    }
  
    return accessCode;
  }



  async getAccessCodeByUserId(uid:any){
    const queries = [where('uid', '==',uid)];
    return await this.backendService.getDocumentWithQuery('accessCode', queries);
  }
  async getAccessCodeByTripId(tripId:any){
    const queries = [where('tripId', '==',tripId)];
    return await this.backendService.getDocumentWithQuery('accessCode', queries);
  }
}










// async createEmployeeMaster(formData: any) {
//   console.log("emailId", formData.emailId);
//   console.log("name", formData.name);
//   console.log("contactNumber", formData.contactNumber1);
//   console.log("existornot", formData.createLoginAccount);
//   const obj: UserProfile = {
//     email: formData.emailId,
//     fullName: formData.name,
//     mobile: formData.contactNumber1,
//     role: 'Manager',
//     status: false,
//     empId: ''
//   };

//   this.toasterService.showLoader('Creating...');
//   const activityObj = {
//     module: 'master',
//     page: 'employee',
//     action: 'create',
//     title: formData.name,
//   };
//   //check if duplicate employee/driver name exists
//   const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
//     'employeeMaster',
//     'name',
//     formData.name
//   );
//   if (nameExists) {
//     this.toasterService.showToasterWithAction(
//       formData.type === 'employee'
//         ? 'Employee Creation Failed: Duplicate Name'
//         : 'Driver Creation Failed: Duplicate Name',
//       'Ok'
//     );
//     return false;
//   }
//   //check if duplicate employee code exists
//   const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
//     'employeeMaster',
//     'employeeCode',
//     formData.employeeCode
//   );
//   if (codeExists) {
//     this.toasterService.showToasterWithAction(
//       formData.type === 'employee'
//         ? 'Employee Creation Failed: Duplicate Employee Code'
//         : 'Driver Creation Failed: Duplicate Driver Code',
//       'Ok'
//     );
//     return false;
//   }

//   //check if duplicate driver licence number exists
//   if (formData.type === 'driver') {
//     const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
//       'employeeMaster',
//       'licenceNo',
//       formData.licenceNo
//     );
//     if (codeExists) {
//       this.toasterService.showToasterWithAction(
//         'Driver Creation Failed: Duplicate Licence Number',
//         'Ok'
//       );
//       return false;
//     }
//   }

//   const userExists : any = await this.backendService.checkUserExists(
//     formData.emailId
//   );
//   console.log("userExists",userExists);
//   if(userExists)
//   {
//     formData['uid'] =  null;
//     formData.createLoginAccount = false;
//     setTimeout(() => {
//       this.toasterService.showToasterWithAction(
//         'User with this email already exists',
//         'Ok'
//       );
//     }, 2000);
//   }
//   else
//   {
//     if (formData.createLoginAccount == true) {
//         this.profileService
//           .createUserProfile(<UserProfile>obj)
//           .then((success: any) => {
//             // return true;'
//           }).then(async ()=>{
//             const userExists : any = await this.backendService.checkUserExists(
//               formData.emailId
//             );
//             console.log("userExists",userExists);
//             formData['uid'] =  userExists.id;
//           })
//           .catch((error: any) => {
//             throw error;
//           });
//       }
//   }
//   console.log("formdata",formData);
  
//   return this.backendService
//     .addDocumentNew('employeeMaster', formData, activityObj)
//     .then((documentReference: DocumentReference) => {
//       this.toasterService.closeLoader();
//       this.toasterService.success('Employee Master Created');
//       return true;
//     })
//     .catch(error => {
//       console.error('creatEmployeeMaster error', error);
//       this.toasterService.showToasterWithAction(
//         'Employee Master Creation Failed',
//         'Ok'
//       );
//       return false;
//     });
// }