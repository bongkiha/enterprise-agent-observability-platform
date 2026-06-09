package com.enterprise.agentapproval.domain.repository

import com.enterprise.agentapproval.domain.model.CurrentUser
import com.enterprise.agentapproval.domain.model.LoginCommand
import com.enterprise.agentapproval.domain.model.TokenPair
import kotlinx.coroutines.flow.Flow

interface AuthRepository {
    val tokenPair: Flow<TokenPair?>
    suspend fun login(command: LoginCommand): CurrentUser
    suspend fun refreshToken(): TokenPair?
    suspend fun logout()
}
