import { apiRequest } from "@/api/request";
import type {
  DeviceFingerprint,
  IpRiskRecord,
  ListEntry,
  ListEntryPayload,
  PageResult,
  RiskHitLog,
  SecurityRiskQuery
} from "../types/security-risk.types";

export function queryIpRiskRecords(query: SecurityRiskQuery) {
  return apiRequest<PageResult<IpRiskRecord>>({
    method: "GET",
    url: "/api/security-risk/ip-risk-records",
    params: query
  });
}

export function queryDeviceFingerprints(query: SecurityRiskQuery) {
  return apiRequest<PageResult<DeviceFingerprint>>({
    method: "GET",
    url: "/api/security-risk/device-fingerprints",
    params: query
  });
}

export function queryBlacklist(query: SecurityRiskQuery) {
  return apiRequest<PageResult<ListEntry>>({
    method: "GET",
    url: "/api/security-risk/blacklist",
    params: query
  });
}

export function queryGraylist(query: SecurityRiskQuery) {
  return apiRequest<PageResult<ListEntry>>({
    method: "GET",
    url: "/api/security-risk/graylist",
    params: query
  });
}

export function queryRiskHitLogs(query: SecurityRiskQuery) {
  return apiRequest<PageResult<RiskHitLog>>({
    method: "GET",
    url: "/api/security-risk/risk-hit-logs",
    params: query
  });
}

export function createListEntry(type: "blacklist" | "graylist", payload: ListEntryPayload) {
  return apiRequest<ListEntry>({
    method: "POST",
    url: `/api/security-risk/${type}`,
    data: payload
  });
}

export function updateListEntry(type: "blacklist" | "graylist", id: string, payload: ListEntryPayload) {
  return apiRequest<ListEntry>({
    method: "PUT",
    url: `/api/security-risk/${type}/${id}`,
    data: payload
  });
}

export function disableListEntry(type: "blacklist" | "graylist", id: string) {
  return apiRequest<{ success: boolean }>({
    method: "DELETE",
    url: `/api/security-risk/${type}/${id}`
  });
}
