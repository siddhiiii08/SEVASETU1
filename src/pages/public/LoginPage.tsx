import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PublicLayout } from "../../layouts/PublicLayout";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { getDashboardPathForRole } from "../../components/ProtectedRoute";
import { UserRole } from "../../types/models";
import { UserCheck, Gift, Truck, Shield, KeyRound } from "lucide-react";

export const LoginPage: React.FC = () => {
  const { login, demoLogin, setupAdmin, adminStatus, showToast } = usePortal();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const [adminSetupOpen, setAdminSetupOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminConfirm, setAdminConfirm] = useState("");
  const [adminSetupError, setAdminSetupError] = useState("");

  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!email.trim() || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(getDashboardPathForRole(user.role));
    } catch (err) {
      if (adminStatus.setupRequired && email.trim().toLowerCase() === "admin@seva.in") {
        setAdminSetupError("");
        setAdminPassword("");
        setAdminConfirm("");
        setAdminSetupOpen(true);
        showToast(
          "info",
          "Set Administrator Password",
          "No administrator password has been created yet. Choose one now to sign in."
        );
      } else {
        const msg = err instanceof Error ? err.message : "Invalid login credentials.";
        setErrorMsg(msg);
        showToast("error", "Sign in unsuccessful", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (selectedRole: Exclude<UserRole, "Administrator">) => {
    setErrorMsg("");
    setLoading(true);
    try {
      const user = await demoLogin(selectedRole);
      navigate(getDashboardPathForRole(user.role));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Demo login unavailable.";
      setErrorMsg(msg);
      showToast("error", "Demo access failed", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminCardClick = () => {
    setErrorMsg("");
    if (adminStatus.setupRequired) {
      setAdminSetupError("");
      setAdminPassword("");
      setAdminConfirm("");
      setAdminSetupOpen(true);
      return;
    }
    setEmail("admin@seva.in");
    showToast(
      "info",
      "Administrator sign-in",
      "Enter your configured Administrator password or ADMIN_PASSCODE to continue."
    );
    window.setTimeout(() => passwordInputRef.current?.focus(), 60);
  };

  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminSetupError("");
    if (adminPassword.length < 8) {
      setAdminSetupError("Administrator password must be at least 8 characters.");
      return;
    }
    if (adminPassword !== adminConfirm) {
      setAdminSetupError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const user = await setupAdmin({ password: adminPassword });
      setAdminSetupOpen(false);
      navigate(getDashboardPathForRole(user.role));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not complete setup.";
      setAdminSetupError(msg);
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts: {
    role: Exclude<UserRole, "Administrator">;
    person: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      role: "Beneficiary",
      person: "Shantabai Kulkarni",
      detail: "Submit & track essential help requests",
      icon: UserCheck,
    },
    {
      role: "Donor",
      person: "Dr. Arvind Joshi",
      detail: "Offer supplies & view collection status",
      icon: Gift,
    },
    {
      role: "Volunteer",
      person: "Rohan Chougule",
      detail: "View assigned deliveries & mark delivered",
      icon: Truck,
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Unified Login Card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8">
            <h1 className="text-3xl font-bold text-[#1F2A33]">Sign In to SevaSetu</h1>
            <p className="mt-2 text-base text-[#52606D]">
              One unified sign-in for Beneficiaries, Donors, Volunteers, and Administrators. Your
              role and authorized workspace are detected automatically.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 p-4 rounded-xl bg-[#FCECE9] border border-[#B5483A]/40 text-sm text-[#8E2F23]"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-semibold text-[#1F2A33]">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., shantabai@seva.in"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-pass"
                    className="block text-sm font-semibold text-[#1F2A33]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-sm font-semibold text-[#2D5A4A] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  ref={passwordInputRef}
                  id="login-pass"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 px-6 rounded-xl bg-[#2D5A4A] text-white text-base font-semibold hover:bg-[#214438] transition-colors min-h-[52px] disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#52606D]">
              New to SevaSetu?{" "}
              <Link
                to="/register"
                className="font-semibold text-[#2D5A4A] underline underline-offset-4"
              >
                Create an account
              </Link>
            </p>
          </div>

          {/* Quick Role Access & Administrator Setup */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#1F2A33]">Quick Demo & Staff Access</h2>
            <p className="mt-2 text-sm text-[#52606D]">
              Explore community roles with one click, or configure and sign in as the NGO
              Administrator.
            </p>

            <div className="mt-6 space-y-3">
              {demoAccounts.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemo(acc.role)}
                    className="w-full flex items-center justify-between gap-4 p-4 rounded-xl border border-[#D8D0BC] bg-[#FBF7F0] hover:border-[#2D5A4A] hover:bg-[#E8F0EC]/60 text-left transition-colors min-h-[68px]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="p-2.5 rounded-xl bg-[#2D5A4A] text-white shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-bold text-[#1F2A33]">
                          Demo {acc.role}
                        </p>
                        <p className="text-xs text-[#52606D] truncate">
                          {acc.person} · {acc.detail}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-white border border-[#D8D0BC] text-xs font-semibold text-[#2D5A4A] shrink-0">
                      Enter
                    </span>
                  </button>
                );
              })}

              {/* Protected Administrator Entry */}
              <button
                type="button"
                disabled={loading}
                onClick={handleAdminCardClick}
                className="w-full flex items-center justify-between gap-4 p-4 rounded-xl border border-[#D8D0BC] bg-[#FDF3E4]/65 hover:border-[#D98324] hover:bg-[#FDF3E4] text-left transition-colors min-h-[68px]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-[#D98324] text-white shrink-0">
                    <Shield className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-bold text-[#1F2A33]">
                      Administrator Portal
                    </p>
                    <p className="text-xs text-[#52606D] truncate">
                      {adminStatus.setupRequired
                        ? "Sunita Hegde (admin@seva.in) · Click here to create your password"
                        : "Sunita Hegde (admin@seva.in) · Sign in with your configured password"}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-white border border-[#D98324]/40 text-xs font-semibold text-[#7A440B] shrink-0">
                  {adminStatus.setupRequired ? "Set Password" : "Sign In"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* First-Run Administrator Setup Modal */}
      <Modal
        isOpen={adminSetupOpen}
        onClose={() => setAdminSetupOpen(false)}
        title="First-Run Administrator Setup"
        subtitle="Set the initial password for admin@seva.in to secure coordinator access."
      >
        <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#FDF3E4] border border-[#D98324]/40 text-xs text-[#7A440B] flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              This one-time setup protects NGO Administrator actions (user management, request
              approvals, inventory allocation, and reports). Once saved, it cannot be run again.
            </span>
          </div>

          {adminSetupError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FCECE9] border border-[#B5483A]/40 text-xs text-[#8E2F23]"
            >
              {adminSetupError}
            </div>
          )}

          <div>
            <label htmlFor="admin-setup-pass" className="block text-sm font-semibold text-[#1F2A33]">
              New Administrator Password (min 8 characters)
            </label>
            <input
              id="admin-setup-pass"
              type="password"
              required
              minLength={8}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Choose a strong password"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
          </div>

          <div>
            <label
              htmlFor="admin-setup-confirm"
              className="block text-sm font-semibold text-[#1F2A33]"
            >
              Confirm Password
            </label>
            <input
              id="admin-setup-confirm"
              type="password"
              required
              minLength={8}
              value={adminConfirm}
              onChange={(e) => setAdminConfirm(e.target.value)}
              placeholder="Re-enter password"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAdminSetupOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold disabled:opacity-60"
            >
              {loading ? "Configuring..." : "Save & Open Admin Dashboard"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="Enter your registered email address for assistance."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!resetEmail.trim()) return;
            showToast(
              "info",
              "Reset request noted",
              `Please contact your SevaSetu NGO coordinator to reset access for ${resetEmail}.`
            );
            setForgotOpen(false);
            setResetEmail("");
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reset-email" className="block text-sm font-semibold text-[#1F2A33]">
              Registered Email
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
            >
              Request Reset
            </button>
          </div>
        </form>
      </Modal>
    </PublicLayout>
  );
};
