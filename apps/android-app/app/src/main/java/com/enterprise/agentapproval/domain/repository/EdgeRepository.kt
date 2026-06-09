package com.enterprise.agentapproval.domain.repository

import com.enterprise.agentapproval.domain.model.BindEdgeNodeCommand
import com.enterprise.agentapproval.domain.model.EdgeNode

interface EdgeRepository {
    suspend fun bindNode(command: BindEdgeNodeCommand): EdgeNode
    suspend fun listNodes(): List<EdgeNode>
}
