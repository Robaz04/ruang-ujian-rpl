"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useModal } from "@/features/modal/components/modal-provider";
import "../styles/admin-sidebar.css";

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === "left" ? (
        <polyline points="15 18 9 12 15 6" />
      ) : (
        <polyline points="9 18 15 12 9 6" />
      )}
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

function RekapIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

type AdminSidebarProps = {
  admin?: { display_name: string | null; code_name: string | null }
}

export function AdminSidebar({ admin }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { confirm } = useModal();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Initialize from localStorage after mount to prevent hydration mismatch
  useEffect(() => {
    setIsHydrated(true);
    try {
      if (localStorage.getItem("admin-sidebar-collapsed") === "true") {
        setIsCollapsed(true);
      }
    } catch {
      // Storage unavailable or blocked
    }
  }, []);

  // Save collapsed state to localStorage
  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const newState = !prev;
      try {
        localStorage.setItem("admin-sidebar-collapsed", String(newState));
        if (newState) {
          document.documentElement.classList.add("admin-sidebar-collapsed-init");
        } else {
          document.documentElement.classList.remove("admin-sidebar-collapsed-init");
        }
      } catch {
        // Storage unavailable or blocked
      }
      return newState;
    });
  };

  const isDashboardActive = pathname === "/admin/dashboard";
  const isRekapActive = pathname === "/admin/rekap";

  const displayName = admin?.display_name ?? 'Admin';
  const metaLine = admin?.code_name ? `Code - ${admin.code_name}` : 'Asisten';

  const handleLogout = async () => {
    const dikonfirmasi = await confirm({
      title: "Keluar dari sesi Admin?",
      message: "Apakah Anda yakin ingin keluar dari panel admin?",
      confirmLabel: "Ya, keluar",
      cancelLabel: "Batal",
    });
    if (!dikonfirmasi) return;
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        type="button"
        className="admin-mobile-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
      >
        {isOpen ? <CloseIcon /> : <MenuIcon />}
      </button>

      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`admin-sidebar ${isOpen ? "admin-sidebar--open" : ""} ${isCollapsed ? "admin-sidebar--collapsed" : ""} ${!isHydrated ? "admin-sidebar--prehydrate" : ""}`}
        data-collapsed={isCollapsed}
        suppressHydrationWarning
      >
        {/* Toggle button - shown on hover when expanded, always visible when collapsed */}
        {isCollapsed ? (
          <button
            type="button"
            className="admin-sidebar__collapse-toggle admin-sidebar__collapse-toggle--top"
            onClick={toggleCollapse}
            aria-label="Perluas sidebar"
            title="Perluas sidebar"
          >
            <ChevronIcon direction="right" />
          </button>
        ) : (
          <button
            type="button"
            className="admin-sidebar__collapse-toggle admin-sidebar__collapse-toggle--brand"
            onClick={toggleCollapse}
            aria-label="Ciutkan sidebar"
            title="Ciutkan sidebar"
          >
            <ChevronIcon direction="left" />
          </button>
        )}

        <div className="admin-sidebar__brand">
          <img
            src="/logo/ti_unpad.png"
            alt="Logo Teknik Informatika Unpad"
            className="admin-sidebar__logo"
          />
          {!isCollapsed && (
            <div className="admin-sidebar__brand-text">
              <span className="admin-sidebar__brand-title">Ruang Ujian</span>
              <span className="admin-sidebar__brand-sub">Dashboard Asisten</span>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <div className="admin-sidebar__admin">
            <span className="admin-sidebar__admin-avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div className="admin-sidebar__admin-text">
              <span className="admin-sidebar__admin-name">{displayName}</span>
              <span className="admin-sidebar__admin-meta">{metaLine}</span>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="admin-sidebar__admin-collapsed">
            <span className="admin-sidebar__admin-avatar" aria-hidden="true" title={displayName}>
              {displayName.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        <nav className="admin-sidebar__nav" aria-label="Navigasi admin">
          {!isCollapsed && <p className="admin-sidebar__section-title">Menu</p>}
          <ul className="admin-sidebar__menu">
            <li>
              <Link
                href="/admin/dashboard"
                className={`admin-sidebar__link ${isDashboardActive ? "admin-sidebar__link--active" : ""}`}
                onClick={() => setIsOpen(false)}
                title={isCollapsed ? "Dashboard ujian" : undefined}
              >
                <DashboardIcon />
                {!isCollapsed && <span>Dashboard ujian</span>}
              </Link>
            </li>
            <li>
              <Link
                href="/admin/rekap"
                className={`admin-sidebar__link ${isRekapActive ? "admin-sidebar__link--active" : ""}`}
                onClick={() => setIsOpen(false)}
                title={isCollapsed ? "Rekap nilai" : undefined}
              >
                <RekapIcon />
                {!isCollapsed && <span>Rekap nilai</span>}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="admin-sidebar__footer">
          {!isCollapsed && (
            <div className="admin-sidebar__system-status">
              <span>Software Engineering 2026</span>
            </div>
          )}
          <button
            type="button"
            className="admin-sidebar__tool admin-sidebar__tool--logout"
            onClick={() => void handleLogout()}
            title={isCollapsed ? "Keluar" : undefined}
          >
            <LogoutIcon />
            {!isCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
