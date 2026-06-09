import type { RiskEventDetail } from '../models/RiskModels';
import { StatusBadge } from '../components/StatusBadge';

// RiskEventDetailPage gives approvers enough context to understand why a control was triggered.
@Component
export struct RiskEventDetailPage {
  @State private event: RiskEventDetail = {
    id: 'risk-hit-7001',
    riskType: 'ip_blacklist',
    riskLevel: 'high',
    sourceIp: '203.0.113.10',
    deviceId: 'device-fp-abc',
    subject: 'Blocked admin login attempt',
    description: 'IP and device fingerprint matched active blacklist records.',
    happenedAt: '2026-05-29 08:32'
  };

  build() {
    Column({ space: 12 }) {
      Row() {
        Text(this.event.subject)
          .fontSize(20)
          .fontWeight(FontWeight.Bold)
          .fontColor('#101828')
          .layoutWeight(1);
        StatusBadge({ text: this.event.riskLevel, level: 'danger' });
      }
      Text(this.event.description).fontSize(14).fontColor('#475467');
      Text(`Risk Type: ${this.event.riskType}`).fontSize(14).fontColor('#344054');
      Text(`Source IP: ${this.event.sourceIp}`).fontSize(14).fontColor('#344054');
      Text(`Device ID: ${this.event.deviceId}`).fontSize(14).fontColor('#344054');
      Text(`Happened At: ${this.event.happenedAt}`).fontSize(14).fontColor('#344054');
      Button('Create Security Ticket')
        .width('100%')
        .onClick(() => {
          // Production code calls the ticket API and passes risk_event_id for traceability.
        });
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
