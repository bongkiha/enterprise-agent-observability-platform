package com.enterprise.agentapproval.core.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.enterprise.agentapproval.data.local.AppDatabase

// OfflineUploadWorker retries approval and ticket drafts created during weak-network operations.
class OfflineUploadWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val dao = AppDatabase.create(applicationContext).offlineDraftDao()
        val drafts = dao.pendingUploads()

        drafts.forEach { draft ->
            dao.updateStatus(
                localId = draft.localId,
                status = "UPLOADING",
                retryCount = draft.retryCount,
                lastError = null,
                updatedAt = System.currentTimeMillis()
            )

            // Real upload dispatch is wired after repository injection is introduced.
            dao.updateStatus(
                localId = draft.localId,
                status = "FAILED",
                retryCount = draft.retryCount + 1,
                lastError = "Repository dispatcher not configured",
                updatedAt = System.currentTimeMillis()
            )
        }

        return if (drafts.isEmpty()) Result.success() else Result.retry()
    }
}
