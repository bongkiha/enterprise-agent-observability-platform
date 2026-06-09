import { FormEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginByPassword } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";
import { preventDuplicateSubmit } from "@/shared/utils/duplicate-submit";

// LoginPage starts the operator session and stores tokens for guarded enterprise routes.
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [tenantId, setTenantId] = useState("00000000-0000-0000-0000-000000000001");
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await preventDuplicateSubmit("login", () =>
        loginByPassword({ tenantId, identity, password })
      );

      setAuth({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
        permissions: result.permissions
      });
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-panel" onSubmit={submit}>
        <div>
          <p className="eyebrow">企业管理后台</p>
          <h1>登录</h1>
        </div>

        <label>
          租户 ID
          <input value={tenantId} onChange={(event) => setTenantId(event.target.value)} />
        </label>

        <label>
          账号
          <input value={identity} onChange={(event) => setIdentity(event.target.value)} />
        </label>

        <label>
          密码
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error ? <div className="form-error">{error}</div> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? "登录中" : "登录"}
        </button>
      </form>
    </main>
  );
}
