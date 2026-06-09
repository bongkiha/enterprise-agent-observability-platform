package com.enterprise.agentapproval.domain.repository

import com.enterprise.agentapproval.domain.model.ApprovalDecision
import com.enterprise.agentapproval.domain.model.ApprovalTask

interface ApprovalRepository {
    suspend fun listPendingApprovals(): List<ApprovalTask>
    suspend fun approve(decision: ApprovalDecision)
    suspend fun reject(decision: ApprovalDecision)
    suspend fun saveOfflineDecision(decision: ApprovalDecision)
}
