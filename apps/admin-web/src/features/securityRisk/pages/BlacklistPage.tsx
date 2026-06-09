import { useState } from "react";
import { createListEntry, disableListEntry, queryBlacklist, updateListEntry } from "../api/security-risk.api";
import { ListEntryModal } from "../components/ListEntryModal";
import { SecurityRiskTablePage } from "../components/SecurityRiskTablePage";
import type { ListEntry, ListEntryPayload } from "../types/security-risk.types";
import { labelTargetType } from "@/shared/i18n/business-labels";

export function BlacklistPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ListEntry | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const save = async (payload: ListEntryPayload) => {
    if (editing) {
      await updateListEntry("blacklist", editing.id, payload);
    } else {
      await createListEntry("blacklist", payload);
    }
    setModalOpen(false);
    setEditing(null);
    setRefreshKey((value) => value + 1);
  };

  return (
    <>
      <SecurityRiskTablePage<ListEntry>
        key={refreshKey}
        title="黑名单"
        description="在业务处理前直接拦截命中的风险目标。"
        load={queryBlacklist}
        filters="list"
        toolbar={<button type="button" onClick={() => setModalOpen(true)}>新建黑名单</button>}
        columns={[
          { key: "target", title: "目标", render: (item) => `${labelTargetType(item.targetType)}:${item.targetValue}` },
          { key: "tenant", title: "租户", render: (item) => item.tenantId ?? "-" },
          { key: "enabled", title: "启用", render: (item) => (item.enabled ? "是" : "否") },
          { key: "reason", title: "原因", render: (item) => item.reason },
          { key: "expires", title: "过期时间", render: (item) => item.expiresAt ? new Date(item.expiresAt).toLocaleString() : "-" }
        ]}
        renderActions={(item) => (
          <div className="table-actions">
            <button type="button" onClick={() => { setEditing(item); setModalOpen(true); }}>编辑</button>
            <button type="button" onClick={() => { void disableListEntry("blacklist", item.id).then(() => setRefreshKey((value) => value + 1)); }}>禁用</button>
          </div>
        )}
      />
      <ListEntryModal title="黑名单条目" open={modalOpen} entry={editing} onClose={() => { setModalOpen(false); setEditing(null); }} onSubmit={save} />
    </>
  );
}
