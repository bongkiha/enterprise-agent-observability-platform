export interface ApiResponse<TData> {
  code: 0 | string;
  message: string;
  data?: TData;
  requestId: string;
}

export interface PageQuery {
  page: number;
  pageSize: number;
}

export interface PageResult<TItem> {
  items: TItem[];
  total: number;
}

