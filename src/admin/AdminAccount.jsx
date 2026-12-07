import { useState } from "react";
import api, { apiError } from "../api";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";

export default function AdminAccount() {
  const { admin } = useAdminAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (form.next.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }
    if (form.next !== form.confirm) {
      setError("The new passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await api.put("/admin/password", {
        current_password: form.current,
        new_password: form.next,
      });
      setForm({ current: "", next: "", confirm: "" });
      setNotice("Password changed. Use the new password next time you sign in.");
    } catch (requestError) {
      setError(apiError(requestError, "Could not change the password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Account</h1>
          <p className="admin-muted">Signed in as {admin?.email || "an administrator"}.</p>
        </div>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-card admin-form admin-account" onSubmit={handleSubmit}>
        <h2>Change password</h2>
        <p className="admin-muted">
          The seeded password is public knowledge. Set a long password that only clinic staff know
          before the site takes real orders.
        </p>

        <label className="admin-field">
          <span>Current password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={form.current}
            onChange={(event) => update("current", event.target.value)}
            required
          />
        </label>

        <label className="admin-field">
          <span>New password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={form.next}
            onChange={(event) => update("next", event.target.value)}
            required
            minLength={8}
          />
        </label>

        <label className="admin-field">
          <span>Confirm new password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(event) => update("confirm", event.target.value)}
            required
            minLength={8}
          />
        </label>

        <div className="admin-form__actions">
          <button className="admin-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </div>
  );
}
