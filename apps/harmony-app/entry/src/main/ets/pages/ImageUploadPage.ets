// ImageUploadPage demonstrates approval or ticket attachment upload from a mobile device.
@Component
export struct ImageUploadPage {
  @State private selectedName: string = '';
  @State private uploadStatus: string = 'WAITING';

  build() {
    Column({ space: 14 }) {
      Text('Image Upload')
        .fontSize(20)
        .fontWeight(FontWeight.Bold)
        .fontColor('#101828')
        .width('100%');
      Text('Images are uploaded as file assets and then bound to approvals or security tickets.')
        .fontSize(14)
        .fontColor('#475467')
        .width('100%');

      Button('Select Image')
        .width('100%')
        .onClick(() => {
          // Real implementation should use photo picker permission and validate file type and size locally.
          this.selectedName = 'evidence-photo.jpg';
          this.uploadStatus = 'SELECTED';
        });
      Text(`Selected: ${this.selectedName || '-'}`).fontSize(14).fontColor('#344054');
      Text(`Status: ${this.uploadStatus}`).fontSize(14).fontColor('#344054');
      Button('Upload')
        .width('100%')
        .enabled(this.selectedName.length > 0)
        .onClick(() => {
          // Production code calls POST /files/images and records file_asset_id for later binding.
          this.uploadStatus = 'UPLOADED';
        });
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
