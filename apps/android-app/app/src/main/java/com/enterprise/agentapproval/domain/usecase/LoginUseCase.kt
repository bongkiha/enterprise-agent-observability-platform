package com.enterprise.agentapproval.domain.usecase

import com.enterprise.agentapproval.domain.model.CurrentUser
import com.enterprise.agentapproval.domain.model.LoginCommand
import com.enterprise.agentapproval.domain.repository.AuthRepository

// LoginUseCase keeps authentication workflow outside the ViewModel for testable business orchestration.
class LoginUseCase(private val authRepository: AuthRepository) {
    suspend operator fun invoke(username: String, password: String): CurrentUser {
        return authRepository.login(LoginCommand(username, password))
    }
}
