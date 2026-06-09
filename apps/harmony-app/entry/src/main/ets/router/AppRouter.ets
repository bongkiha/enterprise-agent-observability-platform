export enum AppRoute {
  Home = 'Home',
  ApprovalList = 'ApprovalList',
  ApprovalDetail = 'ApprovalDetail',
  TicketHandle = 'TicketHandle',
  RiskEventDetail = 'RiskEventDetail',
  ScanBindDevice = 'ScanBindDevice',
  ImageUpload = 'ImageUpload',
  OfflineDraft = 'OfflineDraft'
}

export interface RouteParam {
  id?: string
}

// AppRouter centralizes page names so Navigation destinations remain refactor-safe.
export class AppRouter {
  static push(pathStack: NavPathStack, route: AppRoute, param: RouteParam = {}): void {
    pathStack.pushPath({ name: route, param })
  }
}
