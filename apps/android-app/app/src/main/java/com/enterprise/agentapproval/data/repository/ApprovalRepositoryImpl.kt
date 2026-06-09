package com.enterprise.agentapproval.data.repository

import com.enterprise.agentapproval.data.local.OfflineDraftDao
import com.enterprise.agentapproval.data.local.OfflineDraftEntity
import com.enterprise.agentapproval.data.mapper.toDomain
import com.enterprise.agentapproval.data.remote.AgentApprovalApi
import com.enterprise.agentapproval.data.remote.DecisionRequest
import com.enterprise.agentapproval.domain.model.ApprovalDecision
import com.enterprise.agentapproval.domain.model.ApprovalTask
import com.enterprise.agentapproval.domain.repository.ApprovalRepository
import java.util.UUID

class ApprovalRepositoryImpl(
    private val api: AgentApprovalApi,
    private val offlineDraftDao: OfflineDraftDao
) : ApprovalRepository {
    override suspend fun listPendingApprovals(): List<ApprovalTask> {
        return api.approvals().data?.items.orEmpty().map { it.toDomain() }
    }

    override suspend fun approve(decision: ApprovalDecision) {
        api.approve(decision.taskId, DecisionRequest(decision.comment, decision.attachmentRefs))
    }

    override suspend fun reject(decision: ApprovalDecision) {
        api.reject(decision.taskId, DecisionRequest(decision.comment, decision.attachmentRefs))
    }

    override suspend fun saveOfflineDecision(decision: ApprovalDecision) {
        val now = System.currentTimeMillis()
        offlineDraftDao.upsert(
            OfflineDraftEntity(
                localId = UUID.randomUUID().toString(),
                serverId = decision.taskId,
                businessType = if (decision.approved) "APPROVAL_APPROVE" else "APPROVAL_REJECT",
                payload = decision.comment.orEmpty(),
                attachmentRefs = decision.attachmentRefs.joinToString(","),
                retryCount = 0,
                status = "PENDING_UPLOAD",
                lastError = null,
                createdAt = now,
                updatedAt = now
            )
        )
    }
}
