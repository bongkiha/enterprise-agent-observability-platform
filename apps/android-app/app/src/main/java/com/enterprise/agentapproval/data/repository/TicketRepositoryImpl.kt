package com.enterprise.agentapproval.data.repository

import com.enterprise.agentapproval.data.local.OfflineDraftDao
import com.enterprise.agentapproval.data.local.OfflineDraftEntity
import com.enterprise.agentapproval.data.mapper.toDomain
import com.enterprise.agentapproval.data.remote.AgentApprovalApi
import com.enterprise.agentapproval.data.remote.TicketTransitionRequest
import com.enterprise.agentapproval.domain.model.SecurityTicket
import com.enterprise.agentapproval.domain.model.TicketTransition
import com.enterprise.agentapproval.domain.repository.TicketRepository
import java.util.UUID

class TicketRepositoryImpl(
    private val api: AgentApprovalApi,
    private val offlineDraftDao: OfflineDraftDao
) : TicketRepository {
    override suspend fun listTickets(): List<SecurityTicket> {
        return api.tickets().data?.items.orEmpty().map { it.toDomain() }
    }

    override suspend fun transition(transition: TicketTransition) {
        api.transitionTicket(
            transition.ticketId,
            TicketTransitionRequest(transition.status, transition.comment, transition.attachmentRefs)
        )
    }

    override suspend fun saveOfflineTransition(transition: TicketTransition) {
        val now = System.currentTimeMillis()
        offlineDraftDao.upsert(
            OfflineDraftEntity(
                localId = UUID.randomUUID().toString(),
                serverId = transition.ticketId,
                businessType = "TICKET_TRANSITION",
                payload = "${transition.status}|${transition.comment.orEmpty()}",
                attachmentRefs = transition.attachmentRefs.joinToString(","),
                retryCount = 0,
                status = "PENDING_UPLOAD",
                lastError = null,
                createdAt = now,
                updatedAt = now
            )
        )
    }
}
