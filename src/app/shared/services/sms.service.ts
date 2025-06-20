import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SMSService {

  private addTemplateUrl = 'https://control.msg91.com/api/v5/sms/addTemplate';
  private updateTemplateUrl = 'https://control.msg91.com/api/v5/sms/addTemplateVersion';
  private sendMessageUrl = 'https://control.msg91.com/api/v5/flow';
  private authKey = '417710Am1SthGXxp65f990aeP1';

  constructor(private http: HttpClient) { }

  addTemplate(smsRequest: SmsTemplateRequest): Observable<any> {
    const formData = new FormData();
    formData.append('template', smsRequest.template);
    formData.append('sender_id', smsRequest.sender_id);
    formData.append('template_name', smsRequest.template_name);
    formData.append('dlt_template_id', smsRequest.dlt_template_id);
    formData.append('smsType', smsRequest.smsType);

    const headers = new HttpHeaders({
      'authkey': this.authKey,
      'accept': 'application/json'
    });

    return this.http.post(this.addTemplateUrl, formData, { headers });
  }

  updateTemplate(smsRequest: UpdateSmsTemplateRequest): Observable<any> {
    const formData = new FormData();
    formData.append('template_id', smsRequest.template_id);
    formData.append('sender_id', smsRequest.sender_id);
    formData.append('template', smsRequest.template);
    formData.append('dlt_template_id', smsRequest.dlt_template_id);

    const headers = new HttpHeaders({
      'accept': 'application/json',
      'authkey': this.authKey
    });

    return this.http.post(this.updateTemplateUrl, formData, { headers });
  }

  sendMessage(flowRequest: FlowRequest): Observable<any> {
    const headers = new HttpHeaders({
      'authkey': this.authKey,
      'accept': 'application/json',
      'content-type': 'application/json'
    });

    return this.http.post(this.sendMessageUrl, flowRequest, { headers });
  }

}

export interface SmsTemplateRequest {
  template: string;
  sender_id: string;
  template_name: string;
  dlt_template_id: string;
  smsType: string;
}

export interface UpdateSmsTemplateRequest {
  template_id: string;
  sender_id: string;
  template: string;
  dlt_template_id: string;
}

export interface Recipient {
  mobiles: string;
  VAR1: string;
  VAR2: string;
}

export interface FlowRequest {
  template_id: string;
  short_url: string;
  realTimeResponse?: string;
  recipients: Recipient[];
}
