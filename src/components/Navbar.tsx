import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, HeartHandshake, Globe } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { LANGUAGES, LanguageCode } from "../utils/i18n";
import { getDashboardPathForRole } from "./ProtectedRoute";

export const Navbar: React.FC = () => {
  const { currentUser, language, setLanguage, tr, logout } = usePortal();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 bg-[#FBF7F0]/95 backdrop-blur-sm border-b border-[#E5DEC9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-xl font-bold font-heading text-[#2D5A4A] whitespace-nowrap shrink-0"
        >
          <HeartHandshake className="w-6 h-6 text-[#D98324] shrink-0" aria-hidden="true" />
          <span>{tr("brandName")}</span>
        </Link>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#1F2A33]"
        >
          <Link
            to="/"
            className="hover:text-[#2D5A4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {tr("navHome")}
          </Link>
          <Link
            to="/campaigns"
            className="hover:text-[#2D5A4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Disasters
          </Link>
          <Link
            to="/transparency"
            className="hover:text-[#2D5A4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Transparency
          </Link>
          {!currentUser ? (
            <Link
              to="/login"
              className="hover:text-[#2D5A4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {tr("navLogin")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="hover:text-[#B5483A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {tr("logout")}
            </button>
          )}
        </nav>

        {/* Zone 3: Language Switcher + Primary Action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <label htmlFor="public-lang-select" className="sr-only">
            Select language
          </label>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] bg-white">
            <Globe className="w-4 h-4 text-[#2D5A4A] shrink-0" aria-hidden="true" />
            <select
              id="public-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="text-xs font-semibold text-[#1F2A33] bg-transparent focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {currentUser ? (
            <Link
              to={getDashboardPathForRole(currentUser.role)}
              className="px-4 py-2.5 rounded-lg bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] transition-colors whitespace-nowrap shrink-0"
            >
              {tr("navDashboard")}
            </Link>
          ) : (
            <Link
              to="/register"
              className="px-4 py-2.5 rounded-lg bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] transition-colors whitespace-nowrap shrink-0"
            >
              {tr("navRegister")}
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2.5 rounded-lg border border-[#D8D0BC] bg-white text-[#1F2A33] min-w-[44px] min-h-[44px] flex items-center justify-center"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5DEC9] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-base font-medium hover:bg-[#FBF7F0]"
            >
              {tr("navHome")}
            </Link>
            <Link
              to="/campaigns"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-base font-medium hover:bg-[#FBF7F0]"
            >
              Active Disasters
            </Link>
            <Link
              to="/transparency"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-base font-medium hover:bg-[#FBF7F0]"
            >
              Public Transparency
            </Link>
          </div>

          <div className="pt-2 border-t border-[#EFE9D8] flex items-center justify-between gap-3">
            <select
              aria-label="Select language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="px-3 py-2.5 rounded-lg border border-[#D8D0BC] text-sm font-semibold bg-[#FBF7F0]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>

            {currentUser ? (
              <Link
                to={getDashboardPathForRole(currentUser.role)}
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-lg bg-[#2D5A4A] text-white text-sm font-semibold"
              >
                {tr("navDashboard")}
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-[#2D5A4A] text-[#2D5A4A] text-sm font-semibold"
                >
                  {tr("navLogin")}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#2D5A4A] text-white text-sm font-semibold"
                >
                  {tr("navRegister")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
