// AdminLayout: role-gates /admin (site owners go to /dashboard; UX only, the backend enforces access),
// then provides the admin data and renders the page with the Accounts aside.

"use client";

import { useRoleGate } from "../_hooks/useRoleGate";
import { AdminDataProvider } from "../_context/AdminDataContext";
import AccountsAside from "../_components/admin/accounts/AccountsAside";

import cinemaStyles from "../_styling/cinemaTheme.module.css";
import styles from "../_styling/accountsAside.module.css";

export default function AdminLayout({ children }) {
  const { loading, error } = useRoleGate("admin");

  // The cinema look from the first frame, so the page never flashes light while /me loads.
  if (error) return <p className={cinemaStyles.cinemaShell}>{error.message}</p>;
  if (loading) return <p className={cinemaStyles.cinemaShell}>Loading…</p>;
  return (
    <AdminDataProvider>
      <div className={`${cinemaStyles.cinemaShell} ${styles.adminLayout}`}>
        {children}
        <AccountsAside />
      </div>
    </AdminDataProvider>
  );
}
