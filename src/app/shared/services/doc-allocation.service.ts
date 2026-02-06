import { Type } from '@angular/compiler';
import { inject, Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  collectionData,
  CollectionReference,
  doc,
  Firestore,
  getDoc,
  getDocs,
  query,
  setDoc,
  Timestamp,
  where,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { timestamp } from 'rxjs';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class DocAllocationService {
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);
  constructor(private toasterService: ToasterService) { }

  async docAllocation(page: string, date: Timestamp | Date): Promise<string> {
    try {
      const AID = localStorage.getItem('AID');
      let collectionPath = 'accounts/' + AID + '/' + 'docCollection';
      const dbCollection = collection(this.db, collectionPath) as CollectionReference<Type>;

      // const dbCollection = collection(this.db, 'docCollection');
      const q = query(dbCollection, where('docType', '==', page));
      const data = await getDocs(q);
      if (!data.empty) {
        let userDate;
        if (date instanceof Timestamp) {
          userDate = date.seconds * 1000 + date.nanoseconds / 1000000;
          // console.log('inside seconds');
        } else {
          userDate = date.getTime(); // Convert Date object to milliseconds since Unix epoch
        }
        const dateFormat = new Date(userDate);
        const currentyear = dateFormat.getFullYear();
        // console.log('date', dateFormat.getFullYear());
        // let userDate = date.toString()
        // let dateFormat = new Date(userDate)
        // let currentyear = dateFormat.getFullYear()
        // console.log('currentYear', currentyear);
        const data = await getDocs(
          query(
            dbCollection,
            where('year', '==', currentyear),
            where('docType', '==', page)
          )
        );
        if (!data.empty) {
          // console.log('if getDocs condtion first');

          const docs: any[] = [];
          let updateDocValue: any;
          data.forEach(doc => {
            // doc.data() is never undefined for query doc snapshots
            // console.log(doc.id, ' => ', doc.data());
            docs.push({ id: doc.id, ...doc.data() });
          });
          // console.log('docs', docs[0]);
          updateDocValue = docs[0];
          // console.log('updateDocValue', updateDocValue);
          // console.log('updateDocValue last', updateDocValue.lastAllotted);
          // console.log('updateDocValue code', updateDocValue.docCode);
          // console.log('updateDocValue code[]', updateDocValue['docCode']);
          let year = updateDocValue.year;
          const documentId = updateDocValue.id;
          let allotedValue = updateDocValue.lastAllotted;
          // console.log('allotedValue', allotedValue);
          const docCode = updateDocValue.docCode;
          updateDocValue.lastAllotted = allotedValue + 1;
          // console.log('updateDocValue', updateDocValue);
          // let updateDocObject = updateDocValue.reduce((acc, obj) => {
          //   return { ...acc, ...obj };
          // }, {});
          // console.log('updateDocObject', updateDocValue);
          const docRef = doc(dbCollection, documentId);
         await setDoc(docRef, updateDocValue, { merge: true });
        //  console.log('DocAllocation SUCCESS →', docIdFormat);
          year = year?.toString().slice(-2);
          allotedValue = updateDocValue.lastAllotted
            .toString()
            .padStart(5, '0');
          // console.log('lastTwoDigits', year);
          // console.log('allotedValue', allotedValue);
          // console.log('docIdFormat', year + docCode + allotedValue);
          const docIdFormat = year + docCode + allotedValue;
          return docIdFormat;
        } else {
          // console.log('else condtion');
          const docData = await getDocs(
            query(dbCollection, where('docType', '==', page))
          );
          const docs: any[] = [];
          let updateDocValue: any;
          docData.forEach(doc => {
            // doc.data() is never undefined for query doc snapshots
            // console.log(doc.id, ' => ', doc.data());
            docs.push({ id: doc.id, ...doc.data() });
          });
          // console.log('docs', docs);
          updateDocValue = docs[0];
          delete updateDocValue.id;
          // console.log('updateDocValue', updateDocValue);
          updateDocValue.lastAllotted = 0;
          updateDocValue.year = currentyear;
          let allotedValue = updateDocValue.lastAllotted;
          const docCode = updateDocValue.docCode;
          updateDocValue.lastAllotted = allotedValue + 1;
          // let updateDocObject = updateDocValue.reduce((acc, obj) => {
          //   return { ...acc, ...obj };
          // }, {});
          await addDoc(dbCollection, updateDocValue);
          const formatyear = currentyear?.toString().slice(-2);
          allotedValue = updateDocValue.lastAllotted
            .toString()
            .padStart(5, '0');
          // console.log('lastTwoDigits', formatyear);
          // console.log('allotedValue', allotedValue);
          // console.log('docIdFormat', formatyear + docCode + allotedValue);
          const docIdFormat = formatyear + docCode + allotedValue;
          return docIdFormat;
        }
      } else {
        console.error('DocAllocation: No base document found for page:', page);
        const fallbackYear = new Date().getFullYear().toString().slice(-2);
        const fallbackId = `${fallbackYear}${page.slice(0, 2).toUpperCase()}00001`;

        return fallbackId;
      }
    } catch (error) {
      throw error;
    }
  }

  //  docAllocation(page: string) {
  //     const dbCollection = collection(this.db, 'docCollection');
  //     let q = query(dbCollection, where('docType', '==', page))
  //     getDocs(q).then((data) =>  {
  //       if (!data.empty) {
  //         let date = new Date()
  //         let currentyear = date.getFullYear()
  //         console.log("currentYear", currentyear);
  //         getDocs(query(dbCollection, where('year', '==', currentyear))).then(async (data) => {
  //           if (!data.empty) {
  //             const docs: any[] = [];
  //             let updateDocValue : any[] = []
  //             data.forEach(doc => {
  //               // doc.data() is never undefined for query doc snapshots
  //               console.log(doc.id, ' => ', doc.data());
  //               docs.push({ id: doc.id, ...doc.data() });
  //             });
  //             updateDocValue = docs;
  //             console.log("docs",docs);
  //             let year = docs[0].year;
  //             let documentId = docs[0].id;
  //             let allotedValue = docs[0].lastAllotted;
  //             let docCode = docs[0].docCode
  //             updateDocValue[0].lastAllotted = allotedValue + 1;
  //             console.log("updateDocValue", updateDocValue);
  //             let updateDocObject = updateDocValue.reduce((acc, obj) => {
  //               return { ...acc, ...obj };
  //             }, {});
  //             console.log("updateDocObject",updateDocObject);
  //             const docRef = doc(dbCollection, documentId);
  //             await setDoc(docRef, updateDocObject);
  //              year = year?.toString().slice(-2);
  //             allotedValue = updateDocValue[0].lastAllotted.toString().padStart(5,'0')
  //             console.log("lastTwoDigits",year);
  //             console.log("allotedValue",allotedValue);
  //             console.log("docIdFormat",year+docCode+allotedValue);
  //             let docIdFormat = year+docCode+allotedValue
  //             return docIdFormat
  //           }
  //           else {
  //             let docData = await getDocs(query(dbCollection, where('docType', '==', page )))
  //             const docs: any[] = [];
  //             let updateDocValue : any[] = []
  //             docData.forEach(doc => {
  //               // doc.data() is never undefined for query doc snapshots
  //               console.log(doc.id, ' => ', doc.data());
  //               docs.push({ id: doc.id, ...doc.data() });
  //             });
  //             console.log("docData",docData);
  //             console.log("docs",docs);
  //             updateDocValue = docs;
  //             let date = new Date()
  //             let cyear = date.getFullYear()
  //             updateDocValue[0].lastAllotted = 0;
  //             updateDocValue[0].year = cyear;
  //             let documentId = docs[0].id;
  //             let allotedValue = updateDocValue[0].lastAllotted;
  //             let docCode = docs[0].docCode;
  //             updateDocValue[0].lastAllotted = allotedValue + 1;
  //             let updateDocObject = updateDocValue.reduce((acc, obj) => {
  //               return { ...acc, ...obj };
  //             }, {});
  //             const docRef = doc(dbCollection, documentId);
  //             await setDoc(docRef, updateDocObject);
  //              let formatyear = cyear?.toString().slice(-2);
  //             allotedValue = updateDocValue[0].lastAllotted.toString().padStart(5,'0')
  //             console.log("lastTwoDigits",cyear);
  //             console.log("allotedValue",allotedValue);
  //             console.log("docIdFormat",formatyear+docCode+allotedValue);
  //             let docIdFormat = cyear+docCode+allotedValue
  //             return docIdFormat
  //           }
  //         })
  //         return true
  //       }
  //       else {
  //         console.log("No documents found for the specified page");
  //         this.toasterService.showToasterWithAction(
  //                     'No documents found for the specified page',
  //                     'Ok'
  //                   );
  //                   return 0;
  //       }

  //     })

  //   }
}
