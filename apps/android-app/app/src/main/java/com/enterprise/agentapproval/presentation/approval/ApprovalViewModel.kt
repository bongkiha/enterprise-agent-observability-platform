package com.enterprise.agentapproval.presentation.approval

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.enterprise.agentapproval.domain.model.ApprovalDecision
import com.enterprise.agentapproval.domain.model.ApprovalTask
import com.enterprise.agentapproval.domain.repository.ApprovalRepository
import com.enterprise.agentapproval.domain.usecase.SubmitApprovalDecisionUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ApprovalUiState(val loading: Boolean = false, val items: List<ApprovalTask> = emptyList(), val error: String? = null)

class ApprovalViewModel(
    private val approvalRepository: ApprovalRepository,
    private val submitApprovalDecisionUseCase: SubmitApprovalDecisionUseCase
) : ViewModel() {
    private val mutableState = MutableStateFlow(ApprovalUiState())
    val state: StateFlow<ApprovalUiState> = mutableState.asStateFlow()

    fun load() {
        viewModelScope.launch {
            mutableState.value = ApprovalUiState(loading = true)
            runCatching { approvalRepository.listPendingApprovals() }
                .onSuccess { mutableState.value = ApprovalUiState(items = it) }
                .onFailure { mutableState.value = ApprovalUiState(error = it.message) }
        }
    }

    fun decide(decision: ApprovalDecision) {
        viewModelScope.launch {
            if (decision.approved) submitApprovalDecisionUseCase.approve(decision) else submitApprovalDecisionUseCase.reject(decision)
            load()
        }
    }
}
