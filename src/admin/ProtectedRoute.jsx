import { Navigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { admin, checking } = useAdminAuth();

  if (checking) {
    return <div className="admin-loading">Checking your session…</div>;
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
