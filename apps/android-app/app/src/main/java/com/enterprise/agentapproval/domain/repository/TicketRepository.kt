package com.enterprise.agentapproval.domain.repository

import com.enterprise.agentapproval.domain.model.SecurityTicket
import com.enterprise.agentapproval.domain.model.TicketTransition

interface TicketRepository {
    suspend fun listTickets(): List<SecurityTicket>
    suspend fun transition(transition: TicketTransition)
    suspend fun saveOfflineTransition(transition: TicketTransition)
}
