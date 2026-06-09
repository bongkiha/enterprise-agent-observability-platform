package com.enterprise.agentapproval.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface OfflineDraftDao {
    @Query("SELECT * FROM offline_draft ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<OfflineDraftEntity>>

    @Query("SELECT * FROM offline_draft WHERE status IN ('PENDING_UPLOAD', 'FAILED') ORDER BY updatedAt ASC LIMIT :limit")
    suspend fun pendingUploads(limit: Int = 20): List<OfflineDraftEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: OfflineDraftEntity)

    @Query("UPDATE offline_draft SET status = :status, retryCount = :retryCount, lastError = :lastError, updatedAt = :updatedAt WHERE localId = :localId")
    suspend fun updateStatus(localId: String, status: String, retryCount: Int, lastError: String?, updatedAt: Long)
}
