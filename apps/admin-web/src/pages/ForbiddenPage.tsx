import { Link } from "react-router-dom";

// ForbiddenPage gives operators a clear dead end when backend RBAC denies access.
export function ForbiddenPage() {
  return (
    <main className="page-shell">
      <section className="empty-state">
        <h1>403</h1>
        <p>你没有权限访问该工作区。</p>
        <Link to="/dashboard">返回仪表盘</Link>
      </section>
    </main>
  );
}
