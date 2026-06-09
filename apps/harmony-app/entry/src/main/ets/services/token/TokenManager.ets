import preferences from '@ohos.data.preferences'
import type common from '@ohos.app.ability.common'
import type { TokenPair } from '../../models/ApiModels'

// TokenManager owns access/refresh token persistence for pages, HTTP client, and service card refresh.
export class TokenManager {
  private static readonly storeName: string = 'enterprise_token_store'
  private static readonly accessKey: string = 'access_token'
  private static readonly refreshKey: string = 'refresh_token'

  static async save(context: common.Context, tokenPair: TokenPair): Promise<void> {
    const store = await preferences.getPreferences(context, TokenManager.storeName)
    await store.put(TokenManager.accessKey, tokenPair.accessToken)
    await store.put(TokenManager.refreshKey, tokenPair.refreshToken)
    await store.flush()
  }

  static async load(context: common.Context): Promise<TokenPair | undefined> {
    const store = await preferences.getPreferences(context, TokenManager.storeName)
    const accessToken = await store.get(TokenManager.accessKey, '') as string
    const refreshToken = await store.get(TokenManager.refreshKey, '') as string
    if (!accessToken || !refreshToken) {
      return undefined
    }
    return { accessToken, refreshToken }
  }

  static async clear(context: common.Context): Promise<void> {
    const store = await preferences.getPreferences(context, TokenManager.storeName)
    await store.clear()
    await store.flush()
  }
}
