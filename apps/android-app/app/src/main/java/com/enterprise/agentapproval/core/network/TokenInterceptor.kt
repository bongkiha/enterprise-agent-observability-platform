package com.enterprise.agentapproval.core.network

import com.enterprise.agentapproval.core.datastore.TokenDataStore
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.Response

// OkHttp interceptor injects access token and device headers into every enterprise API request.
class TokenInterceptor(private val tokenDataStore: TokenDataStore) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val tokenPair = runBlocking { tokenDataStore.tokenPair.first() }
        val requestBuilder = chain.request().newBuilder()
            .header("x-device-platform", "android")

        if (tokenPair != null) {
            requestBuilder.header("Authorization", "Bearer ${tokenPair.accessToken}")
        }

        return chain.proceed(requestBuilder.build())
    }
}
