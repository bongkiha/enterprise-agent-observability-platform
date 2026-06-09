package com.enterprise.agentapproval.presentation.edge

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.enterprise.agentapproval.domain.model.EdgeNode
import com.enterprise.agentapproval.domain.usecase.BindEdgeNodeUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class EdgeUiState(val binding: Boolean = false, val node: EdgeNode? = null, val error: String? = null)

class EdgeViewModel(private val bindEdgeNodeUseCase: BindEdgeNodeUseCase) : ViewModel() {
    private val mutableState = MutableStateFlow(EdgeUiState())
    val state: StateFlow<EdgeUiState> = mutableState.asStateFlow()

    fun bind(qrPayload: String, location: String?) {
        viewModelScope.launch {
            mutableState.value = EdgeUiState(binding = true)
            runCatching { bindEdgeNodeUseCase(qrPayload, location) }
                .onSuccess { mutableState.value = EdgeUiState(node = it) }
                .onFailure { mutableState.value = EdgeUiState(error = it.message) }
        }
    }
}
