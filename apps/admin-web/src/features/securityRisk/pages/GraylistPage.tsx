import { useState } from "react";
import { createListEntry, disableListEntry, queryGraylist, updateListEntry } from "../api/security-risk.api";
import { ListEntryModal } from "../components/ListEntryModal";
import { SecurityRiskTablePage } from "../components/SecurityRiskTablePage";
import type { ListEntry, ListEntryPayload } from "../types/security-risk.types";
import { labelTargetType } from "@/shared/i18n/business-labels";

export function GraylistPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ListEntry | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const save = async (payload: ListEntryPayload) => {
    if (editing) {
      await updateListEntry("graylist", editing.id, payload);
    } else {
      await createListEntry("graylist", payload);
    }
    setModalOpen(false);
    setEditing(null);
    setRefreshKey((value) => value + 1);
  };

  return (
    <>
      <SecurityRiskTablePage<ListEntry>
        key={refreshKey}
        title="灰名单"
        description="对可疑目标启用更严格限流和审批检查。"
        load={queryGraylist}
        filters="list"
        toolbar={<button type="button" onClick={() => setModalOpen(true)}>新建灰名单</button>}
        columns={[
          { key: "target", title: "目标", render: (item) => `${labelTargetType(item.targetType)}:${item.targetValue}` },
          { key: "tenant", title: "租户", render: (item) => item.tenantId ?? "-" },
          { key: "limit", title: "限流系数", render: (item) => item.rateLimitFactor ?? 4 },
          { key: "approval", title: "审批", render: (item) => item.requiresApproval ? "需要" : "否" },
          { key: "enabled", title: "启用", render: (item) => (item.enabled ? "是" : "否") },
          { key: "reason", title: "原因", render: (item) => item.reason }
        ]}
        renderActions={(item) => (
          <div className="table-actions">
            <button type="button" onClick={() => { setEditing(item); setModalOpen(true); }}>编辑</button>
            <button type="button" onClick={() => { void disableListEntry("graylist", item.id).then(() => setRefreshKey((value) => value + 1)); }}>禁用</button>
          </div>
        )}
      />
      <ListEntryModal graylist title="灰名单条目" open={modalOpen} entry={editing} onClose={() => { setModalOpen(false); setEditing(null); }} onSubmit={save} />
    </>
  );
}
