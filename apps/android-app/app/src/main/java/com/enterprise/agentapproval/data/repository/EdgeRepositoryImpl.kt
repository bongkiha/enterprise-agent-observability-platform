package com.enterprise.agentapproval.data.repository

import com.enterprise.agentapproval.data.mapper.toDomain
import com.enterprise.agentapproval.data.remote.AgentApprovalApi
import com.enterprise.agentapproval.data.remote.BindEdgeNodeRequest
import com.enterprise.agentapproval.domain.model.BindEdgeNodeCommand
import com.enterprise.agentapproval.domain.model.EdgeNode
import com.enterprise.agentapproval.domain.repository.EdgeRepository

class EdgeRepositoryImpl(private val api: AgentApprovalApi) : EdgeRepository {
    override suspend fun bindNode(command: BindEdgeNodeCommand): EdgeNode {
        return requireNotNull(api.bindEdgeNode(BindEdgeNodeRequest(command.qrPayload, command.location)).data).toDomain()
    }

    override suspend fun listNodes(): List<EdgeNode> {
        return emptyList()
    }
}
