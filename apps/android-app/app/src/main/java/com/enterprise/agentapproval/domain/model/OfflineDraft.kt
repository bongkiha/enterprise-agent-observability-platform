package com.enterprise.agentapproval.domain.model

enum class OfflineDraftStatus {
    DRAFT,
    PENDING_UPLOAD,
    UPLOADING,
    UPLOADED,
    FAILED
}

data class OfflineDraft(
    val localId: String,
    val serverId: String?,
    val businessType: String,
    val payload: String,
    val attachmentRefs: String,
    val retryCount: Int,
    val status: OfflineDraftStatus,
    val lastError: String?,
    val createdAt: Long,
    val updatedAt: Long
)
