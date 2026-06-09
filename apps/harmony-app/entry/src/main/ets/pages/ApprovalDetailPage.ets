import type { ApprovalTask } from '../models/ApprovalModels';
import { StatusBadge } from '../components/StatusBadge';

// ApprovalDetailPage shows audit context before an approver allows or rejects a high-risk action.
@Component
export struct ApprovalDetailPage {
  @State private remark: string = '';
  @State private task: ApprovalTask = {
    id: 'approval-1001',
    title: 'High risk tool call approval',
    summary: 'Agent requests production database export permission.',
    category: 'tool_call',
    status: 'PENDING',
    riskLevel: 'high',
    applicantName: 'runtime-agent',
    createdAt: '2026-05-29 10:20'
  };

  build() {
    Scroll() {
      Column({ space: 14 }) {
        Row() {
          Text(this.task.title)
            .fontSize(20)
            .fontWeight(FontWeight.Bold)
            .fontColor('#101828')
            .layoutWeight(1);
          StatusBadge({ text: this.task.status, level: 'danger' });
        }
        Text(this.task.summary).fontSize(14).fontColor('#475467');
        Text(`Applicant: ${this.task.applicantName}`).fontSize(14).fontColor('#344054');
        Text(`Category: ${this.task.category}`).fontSize(14).fontColor('#344054');
        Text(`Created At: ${this.task.createdAt}`).fontSize(14).fontColor('#344054');

        TextArea({ placeholder: 'Approval remark', text: this.remark })
          .height(96)
          .onChange((value: string) => {
            // Remark is written to approval_record for audit and later interview traceability.
            this.remark = value;
          });

        Row({ space: 12 }) {
          Button('Reject')
            .backgroundColor('#D92D20')
            .layoutWeight(1)
            .onClick(() => {
              // Production code calls POST /approval/tasks/:id/reject and stores a local retry draft if offline.
              this.task.status = 'REJECTED';
            });
          Button('Approve')
            .backgroundColor('#1570EF')
            .layoutWeight(1)
            .onClick(() => {
              // Production code calls POST /approval/tasks/:id/approve and then clears related drafts.
              this.task.status = 'APPROVED';
            });
        }
      }
      .padding(16)
      .width('100%');
    }
    .backgroundColor('#F8FAFC');
  }
}
