package com.enterprise.agentapproval.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path

interface AgentApprovalApi {
    @POST("/api/auth/login/password")
    suspend fun login(@Body body: LoginRequest): ApiResponse<LoginResponse>

    @POST("/api/auth/token/refresh")
    suspend fun refresh(@Body body: RefreshTokenRequest): ApiResponse<TokenResponse>

    @GET("/api/approvals/tasks")
    suspend fun approvals(): ApiResponse<PageResponse<ApprovalTaskDto>>

    @POST("/api/approvals/tasks/{id}/approve")
    suspend fun approve(@Path("id") id: String, @Body body: DecisionRequest): ApiResponse<ApprovalTaskDto>

    @POST("/api/approvals/tasks/{id}/reject")
    suspend fun reject(@Path("id") id: String, @Body body: DecisionRequest): ApiResponse<ApprovalTaskDto>

    @GET("/api/approvals/security-tickets")
    suspend fun tickets(): ApiResponse<PageResponse<SecurityTicketDto>>

    @POST("/api/approvals/security-tickets/{id}/transition")
    suspend fun transitionTicket(@Path("id") id: String, @Body body: TicketTransitionRequest): ApiResponse<SecurityTicketDto>

    @POST("/api/edge-nodes/bind")
    suspend fun bindEdgeNode(@Body body: BindEdgeNodeRequest): ApiResponse<EdgeNodeDto>
}

data class ApiResponse<T>(val code: Int, val message: String, val data: T?, val requestId: String)
data class PageResponse<T>(val items: List<T>, val total: Int, val page: Int, val pageSize: Int)
data class LoginRequest(val username: String, val password: String)
data class RefreshTokenRequest(val refreshToken: String)
data class LoginResponse(val accessToken: String, val refreshToken: String, val user: UserDto)
data class TokenResponse(val accessToken: String, val refreshToken: String)
data class UserDto(val id: String, val tenantId: String, val username: String)
data class ApprovalTaskDto(val id: String, val title: String, val category: String, val riskLevel: String, val status: String, val expiresAt: String)
data class DecisionRequest(val comment: String?, val attachmentRefs: List<String>)
data class SecurityTicketDto(val id: String, val title: String, val priority: String, val status: String, val assigneeId: String?)
data class TicketTransitionRequest(val status: String, val comment: String?, val attachmentRefs: List<String>)
data class BindEdgeNodeRequest(val qrPayload: String, val location: String?)
data class EdgeNodeDto(val id: String, val name: String, val status: String, val lastSeenAt: String?)
