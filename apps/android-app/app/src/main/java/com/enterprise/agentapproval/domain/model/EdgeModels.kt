package com.enterprise.agentapproval.domain.model

data class EdgeNode(
    val id: String,
    val name: String,
    val status: String,
    val lastSeenAt: String?
)

data class BindEdgeNodeCommand(
    val qrPayload: String,
    val location: String?
)
