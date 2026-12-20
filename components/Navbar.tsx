"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Lock, ShieldCheck, LogOut, Menu, X } from "lucide-react";

interface NavUser {
  id: string;
  email: string;
  name: string;
  plan: string;
}

export function Navbar() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setUser(data.user ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2ded5] bg-[#f6f4ef]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="w-8 h-8 border border-[#111315] bg-[#111315] text-[#f6f4ef] flex items-center justify-center font-mono-code text-xs font-semibold transition-transform duration-300 group-hover:rotate-6">
            VL
          </span>
          <div className="leading-tight">
            <span className="block font-semibold tracking-tight text-sm text-[#111315]">
              VeriLedger
            </span>
            <span className="block font-mono-code text-[10px] uppercase tracking-widest text-[#585c63]">
              Audit Engine
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-[#585c63]">
          <Link href="/#architecture" className="hover:text-[#111315] transition-colors">
            Architecture
          </Link>
          <Link href="/#engine" className="hover:text-[#111315] transition-colors">
            Live Auditor
          </Link>
          <Link href="/pricing" className="hover:text-[#111315] transition-colors">
            Pricing
          </Link>
          <Link href="/workspace" className="hover:text-[#111315] transition-colors">
            Workspace
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 hover:text-[#111315] transition-colors font-mono-code text-xs"
          >
            <Lock className="w-3.5 h-3.5 text-[#b94e24]" />
            Admin
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e2ded5] bg-white text-xs font-mono-code text-[#111315]"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#147254]" />
                {user.name} · {user.plan.toUpperCase()}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#585c63] hover:text-[#111315] cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 text-sm text-[#111315] hover:text-[#b94e24] transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 bg-[#111315] text-[#f6f4ef] text-sm font-medium hover:bg-[#b94e24] transition-colors duration-300"
              >
                Start auditing
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 border border-[#e2ded5] bg-white text-[#111315]"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#e2ded5] bg-[#f6f4ef] px-4 py-4 space-y-3 text-sm">
          <Link href="/#architecture" className="block py-1" onClick={() => setMobileOpen(false)}>
            Architecture
          </Link>
          <Link href="/#engine" className="block py-1" onClick={() => setMobileOpen(false)}>
            Live Auditor
          </Link>
          <Link href="/pricing" className="block py-1" onClick={() => setMobileOpen(false)}>
            Pricing
          </Link>
          <Link href="/workspace" className="block py-1" onClick={() => setMobileOpen(false)}>
            Workspace
          </Link>
          <Link href="/admin" className="block py-1 font-mono-code" onClick={() => setMobileOpen(false)}>
            Admin Lock
          </Link>
          <div className="pt-2 border-t border-[#e2ded5] flex gap-3">
            {user ? (
              <button onClick={handleLogout} className="px-3 py-2 border border-[#111315] text-xs">
                Sign out ({user.name})
              </button>
            ) : (
              <>
                <Link href="/login" className="px-3 py-2 border border-[#e2ded5] bg-white text-xs">
                  Sign in
                </Link>
                <Link href="/signup" className="px-3 py-2 bg-[#111315] text-[#f6f4ef] text-xs">
                  Start auditing
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
