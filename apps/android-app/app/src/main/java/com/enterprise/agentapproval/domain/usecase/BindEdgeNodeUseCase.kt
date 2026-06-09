package com.enterprise.agentapproval.domain.usecase

import com.enterprise.agentapproval.domain.model.BindEdgeNodeCommand
import com.enterprise.agentapproval.domain.model.EdgeNode
import com.enterprise.agentapproval.domain.repository.EdgeRepository

// Edge binding is triggered by scan result plus optional location evidence.
class BindEdgeNodeUseCase(private val edgeRepository: EdgeRepository) {
    suspend operator fun invoke(qrPayload: String, location: String?): EdgeNode {
        return edgeRepository.bindNode(BindEdgeNodeCommand(qrPayload, location))
    }
}
