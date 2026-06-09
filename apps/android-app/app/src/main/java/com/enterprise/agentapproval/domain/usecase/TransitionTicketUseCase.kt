package com.enterprise.agentapproval.domain.usecase

import com.enterprise.agentapproval.domain.model.TicketTransition
import com.enterprise.agentapproval.domain.repository.TicketRepository

// Ticket transitions use the same offline queue as approvals because field engineers may work in weak networks.
class TransitionTicketUseCase(private val ticketRepository: TicketRepository) {
    suspend operator fun invoke(transition: TicketTransition) {
        runCatching { ticketRepository.transition(transition) }
            .onFailure { ticketRepository.saveOfflineTransition(transition) }
    }
}
