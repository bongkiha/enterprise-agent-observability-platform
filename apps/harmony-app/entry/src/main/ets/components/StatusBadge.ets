// StatusBadge gives operators a compact visual signal for approval, ticket and risk states.
@Component
export struct StatusBadge {
  @Prop text: string = 'PENDING';
  @Prop level: string = 'normal';

  private backgroundColor(): ResourceColor {
    if (this.level === 'danger') {
      return '#FDE2E2';
    }
    if (this.level === 'warning') {
      return '#FFF4D6';
    }
    if (this.level === 'success') {
      return '#DFF7E7';
    }
    return '#E8EEF8';
  }

  private textColor(): ResourceColor {
    if (this.level === 'danger') {
      return '#B42318';
    }
    if (this.level === 'warning') {
      return '#9A6700';
    }
    if (this.level === 'success') {
      return '#067647';
    }
    return '#344054';
  }

  build() {
    Text(this.text)
      .fontSize(12)
      .fontWeight(FontWeight.Medium)
      .fontColor(this.textColor())
      .padding({ left: 8, right: 8, top: 3, bottom: 3 })
      .backgroundColor(this.backgroundColor())
      .borderRadius(6);
  }
}
