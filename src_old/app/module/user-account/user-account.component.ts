import { Component } from '@angular/core';
import { AuthService } from '../../shared/services/auth.service';
import { Renderer2 } from '@angular/core';
import { DocumentService } from '../../shared/services/document.service';

@Component({
  selector: 'app-user-account',
  templateUrl: './user-account.component.html',
  styleUrls: ['./user-account.component.scss'],
})
export class UserAccountComponent {
  constructor(
    private authService: AuthService,
    private renderer: Renderer2,
    public docService: DocumentService
  ) {
    this.docService.documents.subscribe(d => {
      console.log('data', d);
    });

    //     data.forEach((doc:any) => {
    //     // doc.data() is never undefined for query doc snapshots
    //       console.log(doc.id, " => ", doc.data());
    //       // this.documents.push(doc.data());
    // });
  }

  async downloadFile(doc: string) {
    const fileURL = await this.docService.downloadDocument(doc);
    if (fileURL) {
      const link = this.renderer.createElement('a');
      // link.setAttribute('target', '_blank');
      link.setAttribute('href', fileURL);
      // link.setAttribute('download', `products.csv`);
      link.click();
      link.remove();
    }
  }

  logOut() {
    this.authService.logout();
  }
}
