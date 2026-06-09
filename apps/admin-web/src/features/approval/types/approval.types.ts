export interface ApprovalTask {
  id: string;
  tenantId: string;
  applicantId: string;
  approverId: string | null;
  title: string;
  category: string;
  riskLevel: string;
  status: string;
  resourceType: string;
  resourceId: string;
  expiresAt: string;
  createdAt: string;
}

export interface ApprovalRecord {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  operatorId: string;
  comment: string | null;
  createdAt: string;
}

export interface SecurityTicket {
  id: string;
  tenantId: string;
  sourceType: string;
  sourceId: string;
  title: string;
  priority: string;
  status: string;
  assigneeId: string | null;
  description: string | null;
  createdAt: string;
}

export interface SecurityTicketLog {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  operatorId: string;
  comment: string | null;
  createdAt: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
