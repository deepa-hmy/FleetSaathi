import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import {
  CollectionReference,
  DocumentReference,
  Query,
  QueryCompositeFilterConstraint,
  QueryConstraint,
  QueryFieldFilterConstraint,
  collection,
  getDocs,
  or,
  query,
  where,
} from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { Observable } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { DocumentRenewal } from 'src/app/shared/interfaces/document-renewal';

@Injectable({
  providedIn: 'root',
})
export class DocumentRenewalService {
  documentMaster$: Observable<DocumentData[]>;
  documents$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {}

  //get documentMaster
  /**
   * Gets the data for document master
   * @returns Observable of documents
   * @example
   * getAllDocumentMaster().subscribe((document) => {
   * console.log('getAllDocumentMaster', document);
   * });
   *
   * */
  getAllDocumentMaster() {
    this.documentMaster$ = this.backendService.getCollection('documentMaster');
    return this.documentMaster$;
  }

  //get documentMaster
  /**
   * Gets the data for document master
   * @returns Observable of documents
   * @example
   * getAllDocumentMaster().subscribe((document) => {
   * console.log('getAllDocumentMaster', document);
   * });
   *
   * */
  getAllDocuments() {
    this.documents$ = this.backendService.getCollection('documentEntries');
    return this.documents$;
  }

  //get documentEntry
  /**
   * Gets the data for document entry
   * @returns Observable of documents
   * @example
   * getDocumentEntry().subscribe((document) => {
   * console.log('getDocumentEntry', document);
   * });
   *
   * */
  getDocumentEntry(id: string) {
    return this.backendService.getDocument('documentEntries', id);
  }

  //create documentEntry
  /**
   * Creates a new document entry
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  createDocumentEntry(formData: DocumentRenewal) {
    console.log('createDocumentEntry', formData);
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocument('documentEntries', formData)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('createDocumentEntry success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Document Entry Created');
        return true;
      })
      .catch(error => {
        console.error('createDocumentEntry error', error);
        this.toasterService.showToasterWithAction(
          'Document Entry Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //update documentEntry
  /**
   * Updates a document entry
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  updateDocumentEntry(id: string, formData: DocumentRenewal) {
    console.log('updateDocumentEntry', formData);
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocument('documentEntries', id, formData)
      .then(() => {
        console.log('updateDocumentEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Document Entry Updated');
        return true;
      })
      .catch(error => {
        console.error('updateDocumentEntry error', error);
        this.toasterService.showToasterWithAction(
          'Document Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete documentEntry
  /**
   * Deletes a document entry
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteDocumentEntry(id: string) {
    this.toasterService.showLoader('Deleting...');
    return this.backendService
      .deleteDocument('documentEntries', id)
      .then(() => {
        console.log('deleteDocumentEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Document Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteDocumentEntry error', error);
        this.toasterService.showToasterWithAction(
          'Document Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  uploadFile(file: any, filename: string, extension: string) {
    return this.backendService.uploadFile(
      `documents/${Date.now()}-${filename}`,
      file,
      extension
    );
  }
}
