import http from '@ohos.net.http'
import type { HttpClient } from './HttpClient'
import type { PageResult } from '../../models/ApiModels'
import type { ApprovalDecision, ApprovalTask } from '../../models/ApprovalModels'
import type { SecurityTicket, TicketTransition } from '../../models/TicketModels'
import type { RiskEventDetail } from '../../models/RiskModels'
import type { BindDeviceCommand, EdgeNode } from '../../models/EdgeModels'

// ApprovalApi maps backend enterprise APIs to strongly typed ArkTS service methods.
export class ApprovalApi {
  constructor(private readonly client: HttpClient) {}

  listApprovals(): Promise<PageResult<ApprovalTask>> {
    return this.client.request<PageResult<ApprovalTask>>('/api/approvals/tasks')
  }

  approve(decision: ApprovalDecision): Promise<ApprovalTask> {
    return this.client.request<ApprovalTask>(`/api/approvals/tasks/${decision.taskId}/approve`, {
      method: http.RequestMethod.POST,
      body: { comment: decision.comment, attachmentRefs: decision.attachmentRefs }
    })
  }

  reject(decision: ApprovalDecision): Promise<ApprovalTask> {
    return this.client.request<ApprovalTask>(`/api/approvals/tasks/${decision.taskId}/reject`, {
      method: http.RequestMethod.POST,
      body: { comment: decision.comment, attachmentRefs: decision.attachmentRefs }
    })
  }

  listTickets(): Promise<PageResult<SecurityTicket>> {
    return this.client.request<PageResult<SecurityTicket>>('/api/approvals/security-tickets')
  }

  transitionTicket(command: TicketTransition): Promise<SecurityTicket> {
    return this.client.request<SecurityTicket>(`/api/approvals/security-tickets/${command.ticketId}/transition`, {
      method: http.RequestMethod.POST,
      body: { status: command.status, comment: command.comment, attachmentRefs: command.attachmentRefs }
    })
  }

  riskEventDetail(id: string): Promise<RiskEventDetail> {
    return this.client.request<RiskEventDetail>(`/api/security-risk/risk-hit-logs/${id}`)
  }

  bindDevice(command: BindDeviceCommand): Promise<EdgeNode> {
    return this.client.request<EdgeNode>('/api/edge-nodes/bind', {
      method: http.RequestMethod.POST,
      body: command
    })
  }
}
