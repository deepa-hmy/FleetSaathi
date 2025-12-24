/* eslint-disable @typescript-eslint/ban-types */
import { ChangeDetectorRef, Component, Inject, ViewChild } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { UploadService } from '../../services/upload.service';
import {
  Storage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  getStorage,
  getMetadata,
  deleteObject,
} from '@angular/fire/storage';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';
import { TagsComponent } from '../tags/tags.component';
import { MatInput } from '@angular/material/input';
import { map } from 'rxjs';
import { elements } from 'chart.js';
import { Timestamp } from '@angular/fire/firestore';
import { object } from '@angular/fire/database';
import { ToasterService } from '../../services/toaster.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-file-manager',
  templateUrl: './file-manager.component.html',
  styleUrls: ['./file-manager.component.scss'],
})
export class NewFileManagerComponent {
  // addOnBlur = true;
  // readonly separatorKeysCodes = [ENTER, COMMA] as const;
  // fruits: any[] = [{ name: 'Lemon' }, { name: 'Lime' }, { name: 'Apple' }];
  @ViewChild(MatInput, { static: false }) fileInput: MatInput;
  files: any[] = [];
  allFiles: any[] = [];
  dynamicArrays: any = {};
  mainArray: any = {};
  // newArray: any = {};
  saveObjData: any;
  tempFiles: any[] = [];
  tags: any[] = [];
  action: any;

  constructor(
    public uploadService: UploadService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    public storage: Storage,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<NewFileManagerComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data123", data);
  }

  ngOnInit() {
    console.log('get data in model', this.data);
    if (this.data && this.data.object) {
      for (const key in this.data.object) {
        if (Array.isArray(this.data.object[key])) {
          console.log(`Array name: ${key}, ${this.data.object[key]}`);
          this.dynamicArrays[key] = this.data.object[key]
            ? this.data.object[key]
            : [];
          this.mainArray[key] = this.data.object[key]
            ? this.data.object[key]
            : [];
          this.data.object[key]
            ? this.tempFiles.push(...this.data.object[key])
            : [];
        }
      }
    }
    console.log('get data in model  this.dynamicArrays', this.dynamicArrays);
    if (this.data && this.data.data) {
      this.saveObjData = this.data.data;
      this.action = this.saveObjData.action;
    }
    if (this.tempFiles && this.tempFiles.length) {
      console.log('this.files', this.tempFiles);
      this.getFirebaseFiles(this.tempFiles);
    }
    if (this.data && this.data.tags) {
      this.tags = this.data.tags;
    }
  }

  getFirebaseFiles(files: Array<string>) {
    console.log('files', files);
    files.forEach(element => {
      this.uploadService
        .getFileUpload(element)
        .then((e: any) => {
          console.log('eeeeeeee', e);
          console.log('this.files', this.files);
          e['id'] = element;
          this.files.push(e);
          this.allFiles.push(e);
        })
        .catch(error => {
          console.log('error', error);
        });
    });
  }

  close() {
    const outputObject: any = {};
    this.allFiles.forEach(item => {
      if (!outputObject[item.label]) {
        outputObject[item.label] = [];
      }
      outputObject[item.label].push(item.id);
    });
    console.log("this.allFiles", this.allFiles);
    console.log("outputObject", outputObject);

    this.dialogRef.close(outputObject);
  }

  dynamicArrayKeys(): string[] {
    return Object.keys(this.dynamicArrays);
  }

  dynamicMainArrayKeys(): string[] {
    return Object.keys(this.mainArray);
  }

  dynamicFileUploadArray() {
    return this.mainArray;
  }

  onSelect(event: any, key: string) {
    console.log('event', event);
    console.log('key', key);
    console.log('this?.files', this?.files);
    // if (this?.files?.length > 0 && (key == 'insuranceFile' || key == 'rcBook')) {
    if (this?.files?.length > 0 && key !== 'others' && key !== 'purchaseReceipt' && key !== 'hypothicationFile' && key !== 'beforeFix' && key !== 'afterFix' && key !== 'files') {
      // confiramtionDailog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to overwrite the file?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });

      consfirmDialogRef.afterClosed().subscribe(async result => {
        console.log("result", result)
        if (result) {
          await this.removeFile(this.files?.[0]);
          this.addFiles(event, key);
        }
      });
      return;
    }
    this.addFiles(event, key);
  }

  addFiles(event: any, key: string) {
    this.mainArray[key].push(...event.addedFiles);
    let count = this.files.length;
    console.log("count", count)
    let fileName = this.data.data?.fileName;
    if (count >= 1 && fileName) {
      fileName = this.data.data.fileName + '(' + count + ')';
    }
    event.addedFiles.forEach((file: any) => {
      let uploadFileName = fileName ? fileName : file.name;
      console.log("uploadFileName", uploadFileName);
      const storageRef = ref(this.storage, 'file-upload/' + uploadFileName);
      const uploadTask = uploadBytesResumable(storageRef, file);
      uploadTask.on(
        'state_changed',
        snapshot => {
          const progress =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log('Upload is ' + progress + '% done for ' + uploadFileName);
        },
        error => {
          console.log('Error while uploading ' + uploadFileName + ':', error);
        },
        () => {
          getDownloadURL(uploadTask.snapshot.ref).then(downloadURL => {
            console.log('File ' + uploadFileName + ' available at', downloadURL);
            const storage = getStorage();
            const fileRef = ref(storage, 'file-upload/' + uploadFileName);
            console.log("fileRef", fileRef);
            getMetadata(fileRef)
              .then((metadata: any) => {
                console.log('Metadata for ', metadata);
                metadata['label'] = key;
                metadata['url'] = downloadURL;
                metadata['tags'] = [metadata['label'], ...this.tags];
                this.allFiles.unshift(metadata);
                console.log('Metadata for ' + uploadFileName + ':', metadata);
                this.cdRef.detectChanges();
                console.log('allFiles', this.allFiles);
                this.saveObjData['name'] = uploadFileName;
                this.uploadService.addFileRecord(this.saveObjData, metadata, fileName)
                  // .then((success: any) => {
                  //   this.allFiles.map((x: any) => {
                  //     if (x.url === metadata.url) {
                  //       x['id'] = success.id;
                  //       this.files.unshift(x);
                  //     }
                  //     return x;
                  //   });

                  // Comment this because after upload new its store same name in every files
                  // this.allFiles = this.allFiles.map(file => ({
                  //   ...file,
                  //   displayName: uploadFileName
                  // }));
                  // this.files = this.files.map(file => ({
                  //   ...file,
                  //   displayName: uploadFileName
                  // }));

                  //   console.log(
                  //     'file upload record created',
                  //     success.id,
                  //     this.allFiles
                  //   );
                  // })
                  .then((success: any) => {
                    if (!success || !success.id) {
                      console.warn('File uploaded but document reference missing');
                      return;
                    }

                    this.allFiles.map((x: any) => {
                      if (x.url === metadata.url) {
                        x['id'] = success.id;
                        this.files.unshift(x);
                      }
                      return x;
                    });

                    console.log(
                      'file upload record created',
                      success.id,
                      this.allFiles
                    );
                  })

                  .catch(error => {
                    console.log('error', error);
                  });
              })
              .catch(error => {
                console.log('Metadata error for ' + uploadFileName + ':', error);
              });
          });
        }
      );
    });
  }

  formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes: string[] = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i: number = Math.floor(Math.log(bytes) / Math.log(k));
    const sizeInUnits: number = bytes / Math.pow(k, i);
    return `${Math.round(sizeInUnits * 100) / 100} ${sizes[i]}`;
  }

  transformText(input: string): string {
    const words = input.split(/(?=[A-Z])/).join(' '); // Split camel case
    return words.charAt(0).toUpperCase() + words.slice(1);
  }

  //previous code
  // removeFile(file: any) {
  //   console.log('file to be remove', file);
  //   const storage = getStorage();
  //   const desertRef = ref(storage, 'file-upload/' + file.name);
  //   const tempFile = file;
  //   deleteObject(desertRef)
  //     .then(() => {
  //       console.log('file deleted success');
  //       this.uploadService.deleteFileRecord(
  //         this.allFiles[this.allFiles.indexOf(tempFile)].id,
  //         tempFile.name
  //       );
  //       this.allFiles.splice(this.allFiles.indexOf(tempFile), 1);
  //       this.files.splice(this.files.indexOf(tempFile), 1);
  //     })
  //     .catch(error => {
  //       console.log('file deleted failed', error);
  //     });
  // }

  removeFile(file: any) {
    const storage = getStorage();
    const desertRef = ref(storage, 'file-upload/' + file.name);

    // Find the index of the file in the array using its unique 'name'
    const fileIndex = this.allFiles.findIndex(f => f.name === file.name);

    deleteObject(desertRef)
      .then(() => {
        console.log('file deleted success');
        // Ensure the file was found before trying to access it
        if (fileIndex > -1) {
          // Get the correct file object from the array
          const fileToRemove = this.allFiles[fileIndex];

          // Use the file object's ID for your service call
          this.uploadService.deleteFileRecord(fileToRemove.id, fileToRemove.name);

          // Remove the file from both arrays using the correct index/reference
          this.allFiles.splice(fileIndex, 1);
          this.files.splice(this.files.indexOf(fileToRemove), 1);
        }
      })
      .catch(error => {
        console.log('file deleted failed', error);
      });
  }

  getFilterFile() {
    return Object.keys(this.dynamicArrays).length > 1
      ? 'All Files'
      : this.transformText(Object.keys(this.dynamicArrays)[0]);
  }

  onRemove(event: any, key: any) {
    console.log('event', event, key);
    this.dynamicArrays[key].splice(this.dynamicArrays[key].indexOf(event), 1);
    this.files.splice(this.files.indexOf(event), 1);
  }

  selectMenu(key: string) {
    console.log('all files', this.allFiles, this.dynamicArrays);
    if (key !== 'all') {
      this.dynamicArrays = { [key]: this.mainArray[key] || [] };
      this.files = this.allFiles.filter((x: any) => {
        return x['label'] === key;
      });
    } else {
      this.dynamicArrays = this.mainArray;
      this.files = this.allFiles;
    }
  }

  getBgColor(cellValue: string): string {
    const keys = Object.keys(this.mainArray);
    if (cellValue === keys[0]) {
      return 'text-soft-primary';
    } else if (cellValue === keys[1]) {
      return 'text-soft-success';
    } else if (cellValue === keys[2]) {
      return 'text-soft-info';
    } else if (cellValue === keys[3]) {
      return 'text-soft-tagus';
    } else if (cellValue === keys[4]) {
      return 'text-soft-danger';
    } else if (cellValue === keys[5]) {
      return 'text-soft-warning';
    } else if (cellValue === keys[6]) {
      return 'text-soft-secondary';
    } else if (cellValue === keys[7]) {
      return 'text-soft-dark';
    } else {
      return 'text-soft-light';
    }
  }

  getSelectedMenu(menuKey: string) {
    const isSelected =
      Object.keys(this.dynamicArrays).includes(menuKey) &&
      Object.keys(this.dynamicArrays).length === 1;
    if (menuKey === 'all') {
      return Object.keys(this.dynamicArrays).length > 1 ? 'hereaBlue' : '';
    } else {
      return isSelected ? 'hereaBlue' : '';
    }
  }

  getFileIcon(file: any) {
    if (file && (file.type || file.contentType)) {
      if (
        (file && file.type && file.type.includes('image')) ||
        (file && file.contentType && file.contentType.includes('image'))
      )
        return file.url;
      else if (
        (file && file.type && file.type.includes('xlsx')) ||
        (file && file.contentType && file.contentType.includes('sheet'))
      )
        return 'assets/img/icon/xl4.png';
      else if (
        (file && file.type && file.type.includes('doc')) ||
        (file && file.contentType && file.contentType.includes('document'))
      )
        return 'assets/img/icon/doc.png';
      else if (
        (file && file.type && file.type.includes('pdf')) ||
        (file && file.contentType && file.contentType.includes('pdf'))
      )
        return 'assets/img/icon/pdf2.png';
      else if (
        (file && file.type && file.type.includes('txt')) ||
        (file && file.contentType && file.contentType.includes('text'))
      )
        return 'assets/img/icon/txt.png';
      else return 'assets/img/icon/folder.png';
    }
  }

  fileTags(file: any) {
    console.log('file', file);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '50dvw';
    dialogConfig.maxHeight = '50dvh';
    dialogConfig.minWidth = '30dvw';
    dialogConfig.enterAnimationDuration = '20ms';
    dialogConfig.exitAnimationDuration = '10ms';
    dialogConfig.disableClose = true;
    const filterTags = file.tags.filter((element: any) => {
      return (
        typeof element !== 'object' &&
        !this.tags.includes(element) &&
        element !== file.label
      );
      // return !this.tags.includes(element) && element !== file.label;
    });
    dialogConfig.data = filterTags;
    const dialogRef = this.dialog.open(TagsComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log('result', result);
      if (!result) return;
      file.tags = [...result, ...this.tags, file.label];
      this.uploadService
        .updateFileUpload(file.id, file, this.saveObjData)
        .then((success: any) => {
          console.log('success', success);
        })
        .catch(error => {
          console.log('error', error);
        });
    });
  }

  editFileName(file: any) {
    console.log('file name edited', file.name);
    file.isEdit = true;
  }

  saveFileName(file: any, input: any) {
    console.log('file name edited', file.displayName, input);
    const ext = file.displayName.slice(((file.displayName.lastIndexOf('.') - 1) >>> 0) + 2);
    file.displayName = input + '.' + ext;
    this.uploadService
      .updateFileUpload(file.id, file, this.saveObjData)
      .then((success: any) => {
        console.log('success', success);
      })
      .catch(error => {
        console.log('error', error);
      });
    file.isEdit = false;
  }

  getFileName(file: any) {
    return file.displayName.split('.').slice(0, -1).join('.');
  }

  getSpecificTag(file: any) {
    let filterTags = file.tags.filter((element: any) => {
      return (
        typeof element !== 'object' &&
        !this.tags.includes(element) &&
        element !== file.label
      );
    });
    filterTags = filterTags.map((tag: any) => `#${tag}`);
    return filterTags.join(' ');
  }
}
