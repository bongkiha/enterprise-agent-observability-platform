package com.enterprise.agentapproval.domain.model

data class LoginCommand(
    val username: String,
    val password: String
)

data class TokenPair(
    val accessToken: String,
    val refreshToken: String
)

data class CurrentUser(
    val userId: String,
    val tenantId: String,
    val username: String
)
