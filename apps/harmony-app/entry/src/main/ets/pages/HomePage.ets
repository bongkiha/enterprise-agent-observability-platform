import { AppRoute, AppRouter } from '../router/AppRouter';
import { ApprovalListPage } from './ApprovalListPage';
import { ApprovalDetailPage } from './ApprovalDetailPage';
import { TicketHandlePage } from './TicketHandlePage';
import { RiskEventDetailPage } from './RiskEventDetailPage';
import { ScanBindDevicePage } from './ScanBindDevicePage';
import { ImageUploadPage } from './ImageUploadPage';
import { OfflineDraftPage } from './OfflineDraftPage';

// HomePage defines the top-level Navigation tree shared by phone, tablet and foldable layouts.
@Entry
@Component
struct HomePage {
  private pathStack: NavPathStack = new NavPathStack();

  @Builder
  private routeBuilder(name: string) {
    if (name === AppRoute.ApprovalList) {
      ApprovalListPage();
    } else if (name === AppRoute.ApprovalDetail) {
      ApprovalDetailPage();
    } else if (name === AppRoute.TicketHandle) {
      TicketHandlePage();
    } else if (name === AppRoute.RiskEventDetail) {
      RiskEventDetailPage();
    } else if (name === AppRoute.ScanBindDevice) {
      ScanBindDevicePage();
    } else if (name === AppRoute.ImageUpload) {
      ImageUploadPage();
    } else if (name === AppRoute.OfflineDraft) {
      OfflineDraftPage();
    }
  }

  build() {
    Navigation(this.pathStack) {
      Column({ space: 12 }) {
        Text('Enterprise Approval')
          .fontSize(24)
          .fontWeight(FontWeight.Bold)
          .fontColor('#101828')
          .width('100%');
        Text('Mobile approval, ticket handling, risk review and offline drafts.')
          .fontSize(14)
          .fontColor('#667085')
          .width('100%');

        Button('Approval Center')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.ApprovalList));
        Button('Security Ticket')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.TicketHandle));
        Button('Risk Event Detail')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.RiskEventDetail));
        Button('Scan Device Binding')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.ScanBindDevice));
        Button('Image Upload')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.ImageUpload));
        Button('Offline Drafts')
          .width('100%')
          .onClick(() => AppRouter.push(this.pathStack, AppRoute.OfflineDraft));
      }
      .padding(16)
      .width('100%')
      .height('100%')
      .backgroundColor('#F8FAFC');
    }
    .title('Mobile Approval')
    .navDestination(this.routeBuilder);
  }
}
