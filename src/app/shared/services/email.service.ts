import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EmailService {

  private createTemplateUrl = 'https://control.msg91.com/api/v5/email/templates';
  private sendEmailUrl = 'https://control.msg91.com/api/v5/email/send';
  private authKey = '417710Am1SthGXxp65f990aeP1';

  constructor(private http: HttpClient) { }

  createTemplate(emailTemplateRequest: EmailTemplateRequest): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'authkey': this.authKey
    });

    return this.http.post(this.createTemplateUrl, emailTemplateRequest, { headers });
  }

  sendEmail(emailRequest: EmailSendRequest): Observable<any> {
    const headers = new HttpHeaders({
      'accept': 'application/json',
      'authkey': this.authKey,
      'content-type': 'application/JSON'
    });

    return this.http.post(this.sendEmailUrl, emailRequest, { headers });
  }
}

export interface EmailTemplateRequest {
  name: string;
  slug: string;
  subject: string;
  body: string;
}

export interface Recipient {
  name: string;
  email: string;
}

export interface EmailVariables {
  [key: string]: string;
}

export interface EmailSendRequest {
  recipients: {
    to: Recipient[];
    cc?: Recipient[];
    bcc?: Recipient[];
    variables: EmailVariables;
  }[];
  from: Recipient;
  domain: string;
  reply_to: { email: string }[];
  attachments: {
    filePath?: string;
    file?: string;
    fileName: string;
  }[];
  template_id: string;
}
