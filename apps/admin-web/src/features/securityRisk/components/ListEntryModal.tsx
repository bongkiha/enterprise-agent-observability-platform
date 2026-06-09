import { useEffect, useState } from "react";
import type { ListEntry, ListEntryPayload, RiskTargetType } from "../types/security-risk.types";
import { labelTargetType } from "@/shared/i18n/business-labels";

interface ListEntryModalProps {
  title: string;
  open: boolean;
  graylist?: boolean;
  entry?: ListEntry | null;
  onClose: () => void;
  onSubmit: (payload: ListEntryPayload) => Promise<void>;
}

const targetTypes: RiskTargetType[] = ["IP", "DEVICE", "USER", "TENANT"];

export function ListEntryModal({ title, open, graylist, entry, onClose, onSubmit }: ListEntryModalProps) {
  const [form, setForm] = useState<ListEntryPayload>({
    targetType: "IP",
    targetValue: "",
    reason: "",
    enabled: true,
    rateLimitFactor: 4,
    requiresApproval: true
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setForm({
      tenantId: entry?.tenantId ?? undefined,
      targetType: entry?.targetType ?? "IP",
      targetValue: entry?.targetValue ?? "",
      reason: entry?.reason ?? "",
      enabled: entry?.enabled ?? true,
      expiresAt: entry?.expiresAt?.slice(0, 16),
      rateLimitFactor: entry?.rateLimitFactor ?? 4,
      requiresApproval: entry?.requiresApproval ?? true
    });
  }, [entry, open]);

  if (!open) {
    return null;
  }

  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <section className="modal-panel">
        <div className="panel-title">
          <h2>{title}</h2>
          <button type="button" onClick={onClose}>关闭</button>
        </div>
        <div className="compact-form">
          <input placeholder="租户 ID" value={form.tenantId ?? ""} onChange={(event) => setForm({ ...form, tenantId: event.target.value || undefined })} />
          <select value={form.targetType} onChange={(event) => setForm({ ...form, targetType: event.target.value as RiskTargetType })}>
            {targetTypes.map((item) => <option key={item} value={item}>{labelTargetType(item)}</option>)}
          </select>
          <input placeholder="目标值" value={form.targetValue} onChange={(event) => setForm({ ...form, targetValue: event.target.value })} />
          <input placeholder="原因" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />
          <input type="datetime-local" value={form.expiresAt ?? ""} onChange={(event) => setForm({ ...form, expiresAt: event.target.value || undefined })} />
          {graylist ? (
            <>
              <input type="number" min="1" value={form.rateLimitFactor ?? 4} onChange={(event) => setForm({ ...form, rateLimitFactor: Number(event.target.value) })} />
              <label className="checkbox-line">
                <input type="checkbox" checked={form.requiresApproval ?? true} onChange={(event) => setForm({ ...form, requiresApproval: event.target.checked })} />
                需要审批
              </label>
            </>
          ) : null}
        </div>
        <div className="action-row">
          <button type="button" disabled={saving} onClick={submit}>{saving ? "保存中" : "保存"}</button>
        </div>
      </section>
    </div>
  );
}
