package com.enterprise.agentapproval.presentation.ticket

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.enterprise.agentapproval.domain.model.SecurityTicket
import com.enterprise.agentapproval.domain.model.TicketTransition
import com.enterprise.agentapproval.domain.repository.TicketRepository
import com.enterprise.agentapproval.domain.usecase.TransitionTicketUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class TicketUiState(val loading: Boolean = false, val items: List<SecurityTicket> = emptyList(), val error: String? = null)

class TicketViewModel(
    private val ticketRepository: TicketRepository,
    private val transitionTicketUseCase: TransitionTicketUseCase
) : ViewModel() {
    private val mutableState = MutableStateFlow(TicketUiState())
    val state: StateFlow<TicketUiState> = mutableState.asStateFlow()

    fun load() {
        viewModelScope.launch {
            mutableState.value = TicketUiState(loading = true)
            runCatching { ticketRepository.listTickets() }
                .onSuccess { mutableState.value = TicketUiState(items = it) }
                .onFailure { mutableState.value = TicketUiState(error = it.message) }
        }
    }

    fun transition(transition: TicketTransition) {
        viewModelScope.launch {
            transitionTicketUseCase(transition)
            load()
        }
    }
}
