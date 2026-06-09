import http from '@ohos.net.http'
import type common from '@ohos.app.ability.common'
import { TokenManager } from '../token/TokenManager'
import type { ApiResponse } from '../../models/ApiModels'

export interface RequestOptions {
  method?: http.RequestMethod
  body?: object | string
  headers?: Record<string, string>
}

// HttpClient wraps HarmonyOS http APIs and injects enterprise token/device headers consistently.
export class HttpClient {
  constructor(
    private readonly context: common.Context,
    private readonly baseUrl: string
  ) {}

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const request = http.createHttp()
    const tokenPair = await TokenManager.load(this.context)
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-device-platform': 'harmony',
      ...(options.headers ?? {})
    }
    if (tokenPair) {
      headers['authorization'] = `Bearer ${tokenPair.accessToken}`
    }

    const response = await request.request(`${this.baseUrl}${path}`, {
      method: options.method ?? http.RequestMethod.GET,
      header: headers,
      extraData: typeof options.body === 'string' ? options.body : JSON.stringify(options.body ?? {})
    })
    request.destroy()

    const body = JSON.parse(String(response.result)) as ApiResponse<T>
    if (body.code !== 0) {
      throw new Error(body.message)
    }
    return body.data
  }
}
