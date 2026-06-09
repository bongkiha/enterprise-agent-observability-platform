import type { DeviceBinding } from '../models/EdgeModels';

// ScanBindDevicePage is the mobile entry for QR-based edge device binding.
@Component
export struct ScanBindDevicePage {
  @State private binding: DeviceBinding = {
    deviceCode: '',
    tenantId: '',
    bindStatus: 'IDLE'
  };

  build() {
    Column({ space: 14 }) {
      Text('Scan Device Binding')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#101828')
        .width('100%');
      Text('Use camera permission to scan an edge node QR code and bind it to the tenant.')
        .fontSize(14)
        .fontColor('#475467')
        .width('100%');

      Button('Mock Scan QR Code')
        .width('100%')
        .onClick(() => {
          // Real implementation should request camera permission and parse the QR payload.
          this.binding = { deviceCode: 'edge-node-001', tenantId: 'tenant-demo', bindStatus: 'SCANNED' };
        });
      Text(`Device: ${this.binding.deviceCode || '-'}`).fontSize(14).fontColor('#344054');
      Text(`Tenant: ${this.binding.tenantId || '-'}`).fontSize(14).fontColor('#344054');
      Text(`Status: ${this.binding.bindStatus}`).fontSize(14).fontColor('#344054');
      Button('Bind Device')
        .width('100%')
        .enabled(this.binding.bindStatus === 'SCANNED')
        .onClick(() => {
          // Production code posts the signed device payload to the edge binding API.
          this.binding.bindStatus = 'BOUND';
        });
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
