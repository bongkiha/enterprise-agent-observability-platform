package com.enterprise.agentapproval.core.worker

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.time.Duration

// Schedules weak-network补传 only when network is connected, with exponential backoff.
object OfflineWorkScheduler {
    fun enqueue(context: Context) {
        val request = OneTimeWorkRequestBuilder<OfflineUploadWorker>()
            .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, Duration.ofSeconds(30))
            .build()

        WorkManager.getInstance(context).enqueue(request)
    }
}
