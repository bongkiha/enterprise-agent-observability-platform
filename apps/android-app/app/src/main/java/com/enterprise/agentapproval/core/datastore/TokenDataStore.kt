package com.enterprise.agentapproval.core.datastore

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.enterprise.agentapproval.domain.model.TokenPair
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.tokenStore by preferencesDataStore(name = "enterprise_token_store")

// TokenDataStore stores access and refresh tokens outside memory so WorkManager can retry after process death.
class TokenDataStore(private val context: Context) {
    private val accessTokenKey = stringPreferencesKey("access_token")
    private val refreshTokenKey = stringPreferencesKey("refresh_token")

    val tokenPair: Flow<TokenPair?> = context.tokenStore.data.map { preferences ->
        val accessToken = preferences[accessTokenKey]
        val refreshToken = preferences[refreshTokenKey]
        if (accessToken.isNullOrBlank() || refreshToken.isNullOrBlank()) null else TokenPair(accessToken, refreshToken)
    }

    suspend fun save(tokenPair: TokenPair) {
        context.tokenStore.edit { preferences ->
            preferences[accessTokenKey] = tokenPair.accessToken
            preferences[refreshTokenKey] = tokenPair.refreshToken
        }
    }

    suspend fun clear() {
        context.tokenStore.edit { it.clear() }
    }
}
