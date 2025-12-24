import { Injectable } from '@angular/core';
import { FileUpload } from '../interfaces/file-upload';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { DocumentReference } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root',
})
export class UploadService {
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) { }

  async addFileRecord(objData: any, fileData: any, fileName: any = null) {
    console.log('formData', objData, fileData);
    // const finalObj: FileUpload = {
    const finalObj: any = {
      module: objData.module,
      page: objData.page,
      documentId: objData?.documentId ?? null,
      vehicleId: objData?.vehicleId ?? null,
      name: fileName ?? fileData.name,
      displayName: fileData.name,
      type: fileData.contentType,
      label: fileData.label,
      size: fileData.size,
      url: fileData.url,
      tags: fileData.tags,
      uploadedDate: fileData.timeCreated,
     uploadedBy: objData.uploadedBy ?? null
    };

    if (objData?.numberPlate) {
      finalObj.numberPlate = objData.numberPlate
    }
    this.toasterService.showLoader('Uploading...');
    const activityObj = {
      module: objData.module,
      page: objData.page,
      action: objData.action,
      title: fileData.name,
    };
    return this.backendService
      .addDocumentNew('fileUpload', finalObj, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('fileUpload success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('File uploaded successfully.');
        return documentReference;
      })
      .catch(error => {
        console.error('fileUpload error', error);
        this.toasterService.showToasterWithAction(
          'file upload Creation Failed',
          'Ok'
        );
        throw error; // 🔥 IMPORTANT
      });
  }

  //update fileUpload
  /**
   * Updates a vehicle master
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateFileUpload(formData).then((success) => {
   * console.log('updateFileUpload', success);
   * });
   * */
  updateFileUpload(id: string, fileData: any, objData: any) {
    this.toasterService.showLoader('Updating...');
    const finalObj: any = {
      module: objData.module,
      page: objData.page,
      documentId: objData.documentId ?? null,
      vehicleId: objData.vehicleId ?? null,
      name: fileData.name,
      // displayName: fileData.displayName,
      displayName: fileData.displayName ?? fileData.name,
      type: fileData.type,
      label: fileData.label,
      size: fileData.size,
      url: fileData.url,
      tags: fileData.tags,
      uploadedDate: fileData.uploadedDate ?? new Date().toISOString(),
      uploadedBy: objData.uploadedBy ?? null
    };
    if (objData?.numberPlate) {
      finalObj.numberPlate = objData.numberPlate
    }
    console.log('updateFileUpload', finalObj);
    return this.backendService
      .updateDocument('fileUpload', id, finalObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Updated');
        return true;
      })
      .catch(error => {
        console.error('updatefileUpload error', error);
        this.toasterService.showToasterWithAction(
          'File Upload Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete file upload record
  /**
   * Deletes an existing file upload record
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteFileRecord(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'vehicleIssueEntry',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('fileUpload', id, activityObj)
      .then(() => {
        console.log('file deleted success');
        this.toasterService.closeLoader();
        this.toasterService.success('File Deleted Successfully.');
        return true;
      })
      .catch(error => {
        console.error('file delete error', error);
        this.toasterService.showToasterWithAction(
          'Error while deleting file.',
          'Ok'
        );
        return false;
      });
  }

  // get fileUpload
  /**
   * Gets the data for a file upload
   * @param id - The id of the file upload
   * @returns Observable of file upload
   * */
  getFileUpload(id: string) {
    return this.backendService.getDocument('fileUpload', id);
  }
}
