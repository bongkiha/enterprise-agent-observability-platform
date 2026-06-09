package com.enterprise.agentapproval.core.network

import com.enterprise.agentapproval.core.datastore.TokenDataStore
import com.enterprise.agentapproval.data.remote.AgentApprovalApi
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory

// NetworkModule is a lightweight dependency factory until Hilt/Koin is introduced.
object NetworkModule {
    fun api(baseUrl: String, tokenDataStore: TokenDataStore): AgentApprovalApi {
        val logging = HttpLoggingInterceptor().apply { level = HttpLoggingInterceptor.Level.BASIC }
        val client = OkHttpClient.Builder()
            .addInterceptor(TokenInterceptor(tokenDataStore))
            .addInterceptor(logging)
            .build()

        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create())
            .build()
            .create(AgentApprovalApi::class.java)
    }
}
