"use client";

import {
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldAlert,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  disabled?: boolean;
  tag?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: <LayoutDashboard className="h-4 w-4" />,
    exact: true,
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: <FolderTree className="h-4 w-4" />,
  },
  {
    href: "/admin/attributes",
    label: "Attributes",
    icon: <SlidersHorizontal className="h-4 w-4" />,
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: <Package className="h-4 w-4" />,
  },
  {
    href: "/admin/orders",
    label: "Orders",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    href: "/admin/shipping",
    label: "Shipping",
    icon: <Truck className="h-4 w-4" />,
  },
  {
    href: "/admin/security",
    label: "COD Guard",
    icon: <ShieldAlert className="h-4 w-4" />,
  },
];

export function AdminShell({
  userName,
  userEmail,
  children,
}: {
  userName: string;
  userEmail: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function renderNavLinks(onNavigate?: () => void) {
    return (
      <nav className="space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          if (item.disabled) {
            return (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-stone-400 cursor-not-allowed"
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.tag ? <Badge variant="neutral">{item.tag}</Badge> : null}
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-rose-50 text-[#7c2d4a]"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] text-stone-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-stone-200/90 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-stone-200/80 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7c2d4a] text-white font-semibold text-sm">
            G
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-stone-900">
              Glossory Commerce
            </p>
            <p className="text-[11px] text-stone-500">Admin Studio</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>
        <div className="border-t border-stone-200/80 p-4">
          <Link
            href="/"
            className="block rounded-lg border border-stone-200 px-3 py-2 text-center text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
          >
            View Storefront
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white border-r border-stone-200">
            <div className="flex h-16 items-center justify-between border-b border-stone-200/80 px-4">
              <span className="text-sm font-semibold text-stone-900">
                Glossory Admin
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium uppercase tracking-wider text-stone-400">
              Catalog & Inventory Control
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-medium text-stone-900">{userName}</p>
              {userEmail ? (
                <p className="text-[11px] text-stone-500">{userEmail}</p>
              ) : null}
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={signingOut}
              onClick={handleSignOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
