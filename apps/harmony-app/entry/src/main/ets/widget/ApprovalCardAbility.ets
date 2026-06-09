import FormExtensionAbility from '@ohos.app.form.FormExtensionAbility';
import formBindingData from '@ohos.app.form.formBindingData';

// ApprovalCardAbility feeds a service card with pending approval count for fast mobile access.
export default class ApprovalCardAbility extends FormExtensionAbility {
  onAddForm(): formBindingData.FormBindingData {
    // Production code should read a cached count that is refreshed by push or periodic sync.
    return formBindingData.createFormBindingData({
      title: 'Pending Approvals',
      pendingCount: 0,
      updatedAt: 'offline'
    });
  }

  onUpdateForm(): void {
    // Keep this hook for refreshing pendingCount when the system updates the service card.
  }
}
