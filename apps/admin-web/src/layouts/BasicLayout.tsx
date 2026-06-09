import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { WebSocketBootstrap } from "@/shared/realtime/WebSocketBootstrap";
import { useNotificationStore } from "@/shared/realtime/notification.store";

// BasicLayout provides the enterprise shell for repeated operational workflows.
export function BasicLayout() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const connected = useNotificationStore((state) => state.connected);

  const logout = () => {
    clearAuth();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <WebSocketBootstrap />
      <aside className="sidebar">
        <div className="brand">Agent 治理平台</div>
        <nav className="nav-list" aria-label="主导航">
          <NavLink to="/dashboard">仪表盘</NavLink>
          <NavLink to="/agent-tasks">Agent 任务</NavLink>
          <NavLink to="/ai-engine-config">大模型配置</NavLink>
          <NavLink to="/approvals">审批中心</NavLink>
          <NavLink to="/security-tickets">安全工单</NavLink>
          <NavLink to="/agent-traces">Agent Trace</NavLink>
          <NavLink to="/tool-call-audit">工具调用审计</NavLink>
          <NavLink to="/quota-consistency">额度一致性</NavLink>
          <NavLink to="/security/ip-risk">IP 风控</NavLink>
          <NavLink to="/security/device-fingerprints">设备指纹</NavLink>
          <NavLink to="/security/blacklist">黑名单</NavLink>
          <NavLink to="/security/graylist">灰名单</NavLink>
          <NavLink to="/security/risk-hit-logs">风控命中日志</NavLink>
        </nav>
      </aside>
      <div className="main-region">
        <header className="topbar">
          <span className={connected ? "ws-online" : "ws-offline"}>
            {connected ? "实时连接在线" : "实时连接离线"}
          </span>
          <span>{user?.username ?? "操作员"}</span>
          <button type="button" onClick={logout}>
            退出登录
          </button>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
