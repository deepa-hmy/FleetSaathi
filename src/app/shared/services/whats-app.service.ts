import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WhatsAppService {

  private createTemplateUrl = 'https://api.msg91.com/api/v5/whatsapp/client-panel-template/';
  private sendMessageUrl = 'https://api.msg91.com/api/v5/whatsapp/client-panel-template/';
  private authKey = '417710Am1SthGXxp65f990aeP1';

  constructor(private http: HttpClient) { }

  createTemplate(templateRequest: WhatsAppTemplateRequest): Observable<any> {
    const headers = new HttpHeaders({
      'authkey': this.authKey,
      'content-type': 'application/JSON'
    });

    return this.http.post(this.createTemplateUrl, templateRequest, { headers });
  }

  sendMessage(templateRequest: WhatsAppTemplateRequest): Observable<any> {
    const headers = new HttpHeaders({
      'authkey': this.authKey,
      'content-type': 'application/JSON'
    });

    return this.http.post(this.sendMessageUrl, templateRequest, { headers });
  }
}

export interface HeaderExample {
  header_text: string[];
}

export interface BodyExample {
  body_text: string[][];
}

export interface Button {
  type: string;
  text: string;
  url?: string;
  example?: string[];
}

export interface Component {
  type: string;
  format?: string;
  text?: string;
  example?: HeaderExample | BodyExample;
  buttons?: Button[];
}

export interface WhatsAppTemplateRequest {
  integrated_number: string;
  template_name: string;
  language: string;
  category: string;
  button_url: boolean;
  components: Component[];
}
