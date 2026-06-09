// EmptyState gives offline and search pages a reusable no-data presentation.
@Component
export struct EmptyState {
  @Prop title: string = 'No data';
  @Prop description: string = 'There are no records to display.';

  build() {
    Column({ space: 8 }) {
      Text(this.title)
        .fontSize(16)
        .fontWeight(FontWeight.Medium)
        .fontColor('#344054');
      Text(this.description)
        .fontSize(13)
        .fontColor('#667085')
        .textAlign(TextAlign.Center);
    }
    .width('100%')
    .padding(24)
    .alignItems(HorizontalAlign.Center);
  }
}
