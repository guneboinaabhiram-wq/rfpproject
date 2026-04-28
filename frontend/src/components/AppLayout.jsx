import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import {
  HouseSimple,
  MagnifyingGlass,
  EnvelopeSimple,
  CalendarBlank,
  ChatCircle,
  Bell,
  Gear,
  SignOut,
  Coins,
} from "@phosphor-icons/react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: HouseSimple, testid: "nav-dashboard" },
  { to: "/search", label: "Find Teachers", icon: MagnifyingGlass, testid: "nav-search" },
  { to: "/requests", label: "Requests", icon: EnvelopeSimple, testid: "nav-requests" },
  { to: "/sessions", label: "Sessions", icon: CalendarBlank, testid: "nav-sessions" },
  { to: "/chat", label: "Messages", icon: ChatCircle, testid: "nav-chat" },
  { to: "/notifications", label: "Notifications", icon: Bell, testid: "nav-notifications" },
  { to: "/settings", label: "Settings", icon: Gear, testid: "nav-settings" },
];

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const { data } = await api.get("/notifications");
        if (mounted) setUnread(data.filter((n) => !n.read).length);
      } catch (_) {}
    };
    load();
    const id = setInterval(load, 15000);
    return () => { mounted = false; clearInterval(id); };
  }, [location.pathname]);

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-[#FDFDF9]">
      {/* Top header */}
      <header
        className="sticky top-0 z-40 bg-white border-b-2 border-[#0A0A0A] flex items-center justify-between px-4 lg:px-8 h-16"
        data-testid="app-header"
      >
        <div className="flex items-center gap-3">
          <button
            className="lg:hidden brut-tag h-9 w-9 flex items-center justify-center bg-white"
            onClick={() => setOpen((v) => !v)}
            data-testid="mobile-menu-toggle"
          >
            <span className="sr-only">Toggle nav</span>
            <div className="space-y-1">
              <div className="w-4 h-0.5 bg-[#0A0A0A]" />
              <div className="w-4 h-0.5 bg-[#0A0A0A]" />
              <div className="w-4 h-0.5 bg-[#0A0A0A]" />
            </div>
          </button>
          <Link to="/dashboard" className="flex items-center gap-2" data-testid="brand-link">
            <div className="w-9 h-9 bg-[#B4F8C8] border-2 border-[#0A0A0A] flex items-center justify-center font-black text-lg">
              S
            </div>
            <span className="font-black text-xl tracking-tight hidden sm:block">SkillSwap</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="brut-tag px-3 py-1.5 bg-[#FBE7C6] flex items-center gap-2"
            data-testid="header-credits"
          >
            <Coins size={18} weight="duotone" />
            <span className="font-bold text-sm">{user.credits}</span>
            <span className="label-tag hidden sm:inline">credits</span>
          </div>
          <Link
            to="/notifications"
            className="brut-tag h-9 w-9 flex items-center justify-center bg-white relative brut-press"
            data-testid="header-notifications"
          >
            <Bell size={18} weight="duotone" />
            {unread > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#FFAEBC] border-2 border-[#0A0A0A] text-[10px] font-bold w-5 h-5 flex items-center justify-center">
                {unread}
              </span>
            )}
          </Link>
          <div
            className="w-9 h-9 border-2 border-[#0A0A0A] flex items-center justify-center font-bold uppercase"
            style={{ background: user.avatar_color || "#B4F8C8" }}
            data-testid="header-avatar"
          >
            {user.username?.[0]?.toUpperCase()}
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${open ? "block" : "hidden"} lg:block fixed lg:sticky top-16 left-0 z-30 w-64 h-[calc(100vh-4rem)] bg-white border-r-2 border-[#0A0A0A] overflow-y-auto`}
          data-testid="app-sidebar"
        >
          <div className="p-4 space-y-1">
            <div className="label-tag text-[#404040] mb-3 px-2">Menu</div>
            {navItems.map((it) => {
              const active = location.pathname.startsWith(it.to);
              const Icon = it.icon;
              return (
                <Link
                  key={it.to}
                  to={it.to}
                  onClick={() => setOpen(false)}
                  data-testid={it.testid}
                  className={`flex items-center gap-3 px-3 py-2.5 border-2 ${active ? "bg-[#B4F8C8] border-[#0A0A0A] shadow-[3px_3px_0px_0px_#0A0A0A]" : "border-transparent hover:border-[#0A0A0A] hover:bg-[#FBE7C6]"} transition-all`}
                >
                  <Icon size={20} weight="duotone" />
                  <span className="font-semibold">{it.label}</span>
                </Link>
              );
            })}
            <div className="pt-4 mt-4 border-t-2 border-[#0A0A0A]">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 border-2 border-transparent hover:border-[#0A0A0A] hover:bg-[#FFAEBC] transition-all"
                data-testid="logout-button"
              >
                <SignOut size={20} weight="duotone" />
                <span className="font-semibold">Log out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-10 max-w-full overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
