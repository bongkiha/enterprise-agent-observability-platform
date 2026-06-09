import UIAbility from '@ohos.app.ability.UIAbility';
import window from '@ohos.window';

// EntryAbility owns the main window and loads the first ArkUI page.
export default class EntryAbility extends UIAbility {
  onWindowStageCreate(windowStage: window.WindowStage): void {
    // HomePage contains the Navigation container for approval mobile workflows.
    windowStage.loadContent('pages/HomePage');
  }
}
