import { Injectable } from '@angular/core';
import { SMSWorkerService } from './smsworker.service';
import { WhatsAppWorkerService } from './whats-app-worker.service';
import { EmailWorkerService } from './email-worker.service';

@Injectable({
  providedIn: 'root'
})
export class CloudFunctionConsumerService {

  constructor(
    private emaiWorkerService: EmailWorkerService,
    private SMSWorkerService: SMSWorkerService,
    private WhatsAppWorkerService: WhatsAppWorkerService,
  ) { }
}
