package com.enterprise.agentapproval.domain.model

data class ApprovalTask(
    val id: String,
    val title: String,
    val category: String,
    val riskLevel: String,
    val status: String,
    val expiresAt: String
)

data class ApprovalDecision(
    val taskId: String,
    val approved: Boolean,
    val comment: String?,
    val attachmentRefs: List<String>
)
