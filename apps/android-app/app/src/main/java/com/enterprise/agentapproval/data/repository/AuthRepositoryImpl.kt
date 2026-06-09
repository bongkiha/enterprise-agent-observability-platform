package com.enterprise.agentapproval.data.repository

import com.enterprise.agentapproval.core.datastore.TokenDataStore
import com.enterprise.agentapproval.data.mapper.toDomain
import com.enterprise.agentapproval.data.remote.AgentApprovalApi
import com.enterprise.agentapproval.data.remote.LoginRequest
import com.enterprise.agentapproval.data.remote.RefreshTokenRequest
import com.enterprise.agentapproval.domain.model.CurrentUser
import com.enterprise.agentapproval.domain.model.LoginCommand
import com.enterprise.agentapproval.domain.model.TokenPair
import com.enterprise.agentapproval.domain.repository.AuthRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

class AuthRepositoryImpl(
    private val api: AgentApprovalApi,
    private val tokenDataStore: TokenDataStore
) : AuthRepository {
    override val tokenPair: Flow<TokenPair?> = tokenDataStore.tokenPair

    override suspend fun login(command: LoginCommand): CurrentUser {
        val response = api.login(LoginRequest(command.username, command.password))
        val data = requireNotNull(response.data) { response.message }
        tokenDataStore.save(TokenPair(data.accessToken, data.refreshToken))
        return data.user.toDomain()
    }

    override suspend fun refreshToken(): TokenPair? {
        val refresh = tokenPairValue()?.refreshToken ?: return null
        val data = api.refresh(RefreshTokenRequest(refresh)).data ?: return null
        val pair = TokenPair(data.accessToken, data.refreshToken)
        tokenDataStore.save(pair)
        return pair
    }

    override suspend fun logout() {
        tokenDataStore.clear()
    }

    private suspend fun tokenPairValue(): TokenPair? {
        return tokenPair.first()
    }
}
