import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/me")
      .then(({ data }) => {
        if (!cancelled) setAdmin(data.admin || null);
      })
      .catch(() => {
        if (!cancelled) setAdmin(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email, password) {
    const { data } = await api.post("/admin/login", { email, password });
    setAdmin(data.admin);
    return data.admin;
  }

  async function logout() {
    try {
      await api.post("/admin/logout");
    } catch {
      // Ignore network errors on logout; clear client state either way.
    }
    setAdmin(null);
  }

  return (
    <AdminAuthContext.Provider value={{ admin, checking, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return context;
}
