export interface ApiResponse<T> {
  code: number
  message: string
  data: T
  requestId: string
}

export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
}
