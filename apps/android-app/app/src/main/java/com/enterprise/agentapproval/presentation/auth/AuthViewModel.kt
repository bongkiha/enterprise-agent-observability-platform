package com.enterprise.agentapproval.presentation.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.enterprise.agentapproval.domain.model.CurrentUser
import com.enterprise.agentapproval.domain.usecase.LoginUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class AuthUiState(val loading: Boolean = false, val user: CurrentUser? = null, val error: String? = null)

class AuthViewModel(private val loginUseCase: LoginUseCase) : ViewModel() {
    private val mutableState = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = mutableState.asStateFlow()

    fun login(username: String, password: String) {
        viewModelScope.launch {
            mutableState.value = AuthUiState(loading = true)
            runCatching { loginUseCase(username, password) }
                .onSuccess { mutableState.value = AuthUiState(user = it) }
                .onFailure { mutableState.value = AuthUiState(error = it.message) }
        }
    }
}
