import type { ApprovalTask } from '../models/ApprovalModels';
import { ApprovalTaskItem } from '../components/ApprovalTaskItem';
import { EmptyState } from '../components/EmptyState';

// ApprovalListPage is the mobile entry for pending approval tasks.
@Component
export struct ApprovalListPage {
  @State private keyword: string = '';
  @State private tasks: ApprovalTask[] = [
    {
      id: 'approval-1001',
      title: 'High risk tool call approval',
      summary: 'Agent requests production database export permission.',
      category: 'tool_call',
      status: 'PENDING',
      riskLevel: 'high',
      applicantName: 'runtime-agent',
      createdAt: '2026-05-29 10:20'
    },
    {
      id: 'approval-1002',
      title: 'Quota rollback confirmation',
      summary: 'Tenant quota rollback requires mobile confirmation.',
      category: 'quota',
      status: 'PENDING',
      riskLevel: 'medium',
      applicantName: 'billing-service',
      createdAt: '2026-05-29 11:05'
    }
  ];

  build() {
    Column({ space: 12 }) {
      TextInput({ placeholder: 'Search approval task', text: this.keyword })
        .onChange((value: string) => {
          // Search criteria should be forwarded to backend pagination API in production.
          this.keyword = value;
        })
        .width('100%');

      if (this.tasks.length === 0) {
        EmptyState({ title: 'No pending approvals', description: 'Approved or rejected tasks are archived automatically.' });
      } else {
        List({ space: 10 }) {
          ForEach(this.tasks, (task: ApprovalTask) => {
            ListItem() {
              ApprovalTaskItem({ task });
            }
          }, (task: ApprovalTask) => task.id);
        }
        .width('100%')
        .layoutWeight(1);
      }
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
