
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardList,
  Truck,
  ExternalLink,
  Menu,
  X,
  LogOut,
  FileText,
} from "lucide-react";
import { logout } from "@/app/login/actions";

interface SidebarProps {
  supplierCount: number;
  activeSupplierCount: number;
  machineryCount: number;
  pendingInquiriesCount: number;
}

export default function AdminSidebar({
  supplierCount,
  activeSupplierCount,
  machineryCount,
  pendingInquiriesCount,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    {
      name: "Job Inquiries",
      href: "/admin/requests",
      icon: ClipboardList,
      badge: pendingInquiriesCount > 0 ? `${pendingInquiriesCount} new` : null,
      badgeColor: "bg-amber-400 text-zinc-950",
    },
    {
      name: "Quotations",
      href: "/admin/quotations",
      icon: FileText,
      badge: null,
      badgeColor: "",
    },
    {
      name: "Partner Plant Yards",
      href: "/admin/suppliers",
      icon: Building2,
      badge: `${supplierCount} yards`,
      badgeColor: "bg-zinc-800 text-zinc-300",
    },
    {
      name: "Partner Fleet Portal",
      href: "/partner/fleet",
      icon: Truck,
      badge: `${machineryCount} units`,
      badgeColor: "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
    },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.08] bg-zinc-950/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-amber-400 font-mono text-xs font-bold text-zinc-950">
            PG
          </div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
            PLANT<span className="text-amber-400">GRID</span> DESK
          </span>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/80 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-white/[0.08] bg-zinc-950 p-6 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-8">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-amber-400 font-mono text-xs font-bold text-zinc-950">
                PG
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-sm font-bold tracking-widest text-white uppercase">
                  PLANT<span className="text-amber-400">GRID</span>
                </span>
                <span className="text-[9px] font-mono tracking-wider text-zinc-500 uppercase">
                  Broker Operations Desk
                </span>
              </div>
            </Link>

            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-zinc-400 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Network Counter Summary */}
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 font-mono space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 uppercase tracking-wider text-[10px]">
                Onboarded Suppliers
              </span>
              <span className="font-bold text-amber-400 text-sm">
                {supplierCount}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 uppercase tracking-wider text-[10px]">
                Active Machines
              </span>
              <span className="font-bold text-white text-sm">
                {machineryCount}
              </span>
            </div>

            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-zinc-500 uppercase tracking-wider text-[10px]">
                Pending Action
              </span>
              <span
                className={`font-bold text-sm ${
                  pendingInquiriesCount > 0
                    ? "text-amber-400 animate-pulse"
                    : "text-emerald-400"
                }`}
              >
                {pendingInquiriesCount}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 font-mono text-xs">
            <p className="px-3 text-[10px] uppercase tracking-widest text-zinc-500 pb-2">
              Operations Navigation
            </p>

            {navLinks.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/admin/requests" &&
                  pathname.startsWith(`${link.href}/`));

              const Icon = link.icon;

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 transition-all ${
                    active
                      ? "bg-amber-400 text-zinc-950 font-bold shadow-md"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{link.name}</span>
                  </div>

                  {link.badge && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        active ? "bg-black text-amber-400" : link.badgeColor
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="space-y-3 border-t border-white/10 pt-6 font-mono text-xs">
          <Link
            href="/#fleet"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Public Marketplace</span>
            </span>
            <span className="text-[10px] text-zinc-600">↗</span>
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors text-left"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out of Desk</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
