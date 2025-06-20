import { Injectable, inject } from '@angular/core';
import { Auth, connectAuthEmulator } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  collectionData,
  connectFirestoreEmulator,
  getDocs,
  query,
} from '@angular/fire/firestore';
import {
  connectStorageEmulator,
  getDownloadURL,
  ref,
  Storage,
} from '@angular/fire/storage';
import { Observable } from 'rxjs';
import { environment } from 'src_old/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DocumentService {
  documents!: Observable<any[]>;
  firestore: Firestore = inject(Firestore);

  constructor(
    public auth: Auth,
    private db: Firestore,
    private storage: Storage
  ) {
    if (!environment.production) {
      connectFirestoreEmulator(db, 'localhost', 8081);
      connectStorageEmulator(storage, 'localhost', 9199);
    }
    this.getDocuments();
  }

  async getDocuments() {
    const itemCollection = collection(this.firestore, 'documents');
    this.documents = collectionData(itemCollection);
  }

  getDropdownList(col: string) {
    return collectionData(collection(this.firestore, col), { idField: 'id' });
  }

  downloadDocument(doc: string) {
    const downloadFile = doc;
    return getDownloadURL(ref(this.storage, downloadFile))
      .then(url => {
        return url;
      })
      .catch(error => {
        // Handle any errors
        return null;
      });
  }
}
