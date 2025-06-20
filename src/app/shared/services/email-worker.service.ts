import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

interface Attachment {
  filename: string;
  content: string; // Base64 encoded string
}

@Injectable({
  providedIn: 'root'
})
export class EmailWorkerService {

  private apiUrl = 'http://localhost:3000/send-email';

  constructor(private http: HttpClient) { }

  sendEmail(to: string, subject: string, text: string, html?: string, attachments?: Attachment[]): Observable<any> {
    const emailData = {
      to: to,
      subject: subject,
      text: text,
      html: html,
      attachments: attachments
    };
    return this.http.post(this.apiUrl, emailData);
  }

}
