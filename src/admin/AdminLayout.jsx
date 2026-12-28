import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import api from "../api";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import BrandMark from "../components/BrandMark.jsx";
import usePageMeta from "../usePageMeta.js";
import "./admin.css";

const links = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/enquiries", label: "Enquiries" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/services", label: "Services" },
  { to: "/admin/blogs", label: "Blog" },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/account", label: "Account" },
];

export default function AdminLayout() {
  usePageMeta("Clinic admin", "Hear Connect clinic administration.", null, { noindex: true });
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [newOrders, setNewOrders] = useState(0);
  const [newEnquiries, setNewEnquiries] = useState(0);

  // Poll so a new order or enquiry shows up in the sidebar without a refresh.
  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const [ordersRes, enquiriesRes] = await Promise.all([
          api.get("/admin/orders/stats"),
          api.get("/admin/enquiries/stats"),
        ]);
        if (!cancelled) {
          setNewOrders(Number(ordersRes.data?.new_orders) || 0);
          setNewEnquiries(Number(enquiriesRes.data?.new_enquiries) || 0);
        }
      } catch {
        // A failed poll should not interrupt admin work.
      }
    }

    const refresh = () => {
      loadStats();
    };

    loadStats();
    window.addEventListener("hc-orders-changed", refresh);
    window.addEventListener("hc-enquiries-changed", refresh);
    const timer = setInterval(loadStats, 30000);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("hc-orders-changed", refresh);
      window.removeEventListener("hc-enquiries-changed", refresh);
    };
  }, []);

  function handleSignOut() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin">
          <BrandMark className="admin-brand__logo" />
          <div>
            <strong>Hear Connect</strong>
            <span>Clinic admin</span>
          </div>
        </Link>

        <nav className="admin-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              end={link.to === "/admin"}
              to={link.to}
              className={({ isActive }) => (isActive ? "admin-nav__link is-active" : "admin-nav__link")}
            >
              {link.label}
              {((link.to === "/admin/orders" && newOrders > 0) ||
                (link.to === "/admin/enquiries" && newEnquiries > 0)) && (
                <span
                  className="admin-nav__badge"
                  aria-label={`${link.to === "/admin/orders" ? newOrders : newEnquiries} new ${link.label.toLowerCase()}`}
                >
                  {link.to === "/admin/orders" ? newOrders : newEnquiries}
                </span>
              )}
            </NavLink>
          ))}
          <Link className="admin-nav__link" to="/" target="_blank" rel="noreferrer">
            View website ↗
          </Link>
        </nav>

        <div className="admin-sidebar__footer">
          <span className="admin-muted">{admin?.email}</span>
          <button className="admin-link-button" type="button" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
