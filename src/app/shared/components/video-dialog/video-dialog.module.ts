import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { VideoDialogComponent } from './video-dialog.component';
import { DashcamVideoComponent } from '../dashcam-video/dashcam-video.component';

@NgModule({
  declarations: [VideoDialogComponent, DashcamVideoComponent],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    MatDialogModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  exports: [VideoDialogComponent],
})
export class VideoDialogModule {}
