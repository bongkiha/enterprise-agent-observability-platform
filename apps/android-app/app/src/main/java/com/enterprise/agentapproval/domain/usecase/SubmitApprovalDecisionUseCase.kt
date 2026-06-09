package com.enterprise.agentapproval.domain.usecase

import com.enterprise.agentapproval.domain.model.ApprovalDecision
import com.enterprise.agentapproval.domain.repository.ApprovalRepository

// Saves an offline approval draft when network submission fails, so SOC decisions are not lost.
class SubmitApprovalDecisionUseCase(private val approvalRepository: ApprovalRepository) {
    suspend fun approve(decision: ApprovalDecision) {
        runCatching { approvalRepository.approve(decision) }
            .onFailure { approvalRepository.saveOfflineDecision(decision) }
    }

    suspend fun reject(decision: ApprovalDecision) {
        runCatching { approvalRepository.reject(decision) }
            .onFailure { approvalRepository.saveOfflineDecision(decision) }
    }
}
