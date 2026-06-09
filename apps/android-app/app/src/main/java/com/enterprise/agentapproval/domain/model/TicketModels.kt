package com.enterprise.agentapproval.domain.model

data class SecurityTicket(
    val id: String,
    val title: String,
    val priority: String,
    val status: String,
    val assigneeId: String?
)

data class TicketTransition(
    val ticketId: String,
    val status: String,
    val comment: String?,
    val attachmentRefs: List<String>
)
