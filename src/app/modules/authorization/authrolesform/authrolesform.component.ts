import { AfterViewInit, Component, OnDestroy, OnInit, Inject, ViewChild, ElementRef, } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Editor, Toolbar } from 'ngx-editor';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData } from '@angular/fire/firestore';
import { AutorazationService } from '../autorazation.service'
import { AuthorizarionRole } from 'src/app/shared/interfaces/authorization-role';
@Component({
  selector: 'app-authrolesform',
  templateUrl: './authrolesform.component.html',
  styleUrls: ['./authrolesform.component.scss']
})
export class AuthrolesformComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('firstInput') firstInput: ElementRef

  action: string;
  showLoader = false;
  authRoleForm: FormGroup;
  editor: Editor;
  html: '';
  toolbar: Toolbar = [
    // default value
    ['bold', 'italic'],
    ['underline', 'strike'],
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear'],
  ];

  hasChange: boolean;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<AuthrolesformComponent>,
    public authService: AutorazationService,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("MAT DAilog data", this.data);
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.authRoleForm = this.fb.group({
      roleName: ["", [Validators.required]],
      roleDescription: [null,],
      status: ['Active', Validators.compose([Validators.required])],
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();

    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.authService
        .getRoleMaster(this.data.id)
        .then((vtm: DocumentData | null) => {
          if (!vtm) {
            this.toasterService.error('Vehicle Type Master not found');
          }
          this.authRoleForm.patchValue(vtm as any);
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.authService
        .getRoleMaster(this.data.id)
        .then((vtm: DocumentData | null) => {
          if (!vtm) {
            this.toasterService.error('Vehicle Type Master not found');
          }
          this.authRoleForm.patchValue(vtm as any);
          this.authRoleForm.disable();
          this.hasChange = false;
        });
    }
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        if (this.firstInput) {
          this.firstInput?.nativeElement.focus({ preventScroll: true })
        }
      }, 500);
    }
    this.authRoleForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  unitChanged(event: Event) {
    // this.authRoleForm.controls['lengthUnit'].setValue(event.value);
    // this.authRoleForm.controls['widthUnit'].setValue(event.value);
    const selectedValue = (event.target as HTMLSelectElement).value;

    // Assuming 'lengthUnit' and 'widthUnit' are form control names
    this.authRoleForm.controls['lengthUnit'].setValue(selectedValue);
    this.authRoleForm.controls['widthUnit'].setValue(selectedValue);
  }

  submitauthRoleForm() {
    // this.showLoader = true;
    this.authRoleForm.controls['roleName'].setValue(this.authRoleForm.controls['roleName'].value.toUpperCase())
    if (this.action === 'create') {
      this.createauthRoleForm();
    } else if (this.action === 'edit') {
      this.updateauthRoleForm();
    }
  }

  createauthRoleForm() {
    this.authService
      .createAuthRole(<AuthorizarionRole>this.authRoleForm.value)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.resetauthRoleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updateauthRoleForm() {
    // this.showLoader = true;
    this.authService
      .updateAuthRole(
        this.data.id,
        <AuthorizarionRole>this.authRoleForm.value
      )
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.resetauthRoleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetauthRoleForm() {
    this.authRoleForm.reset();
  }

  close(status?: string) {
    if (this.hasChange) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }
}
