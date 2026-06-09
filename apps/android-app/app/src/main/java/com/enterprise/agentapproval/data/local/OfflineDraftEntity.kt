package com.enterprise.agentapproval.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "offline_draft")
data class OfflineDraftEntity(
    @PrimaryKey val localId: String,
    val serverId: String?,
    val businessType: String,
    val payload: String,
    val attachmentRefs: String,
    val retryCount: Int,
    val status: String,
    val lastError: String?,
    val createdAt: Long,
    val updatedAt: Long
)
