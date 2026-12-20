import React from "react";
import { Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { EmergencyBanner } from "../components/EmergencyBanner";
import { HeartHandshake, Phone, Mail, MapPin } from "lucide-react";

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1F2A33]">
      <EmergencyBanner />
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="bg-[#1F2A33] text-[#FBF7F0] border-t border-[#2D5A4A]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="inline-flex items-center gap-2.5 text-xl font-bold font-heading text-white">
              <HeartHandshake className="w-6 h-6 text-[#D98324]" aria-hidden="true" />
              <span>SevaSetu</span>
            </div>
            <p className="mt-3 text-sm text-[#D5DCE2] leading-relaxed max-w-sm">
              Emergency Essentials Request & Distribution Portal connecting Belagavi communities,
              old-age homes, and rural families with verified local donors and relief volunteers.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Quick Links</h3>
            <ul className="space-y-2 text-sm text-[#D5DCE2]">
              <li>
                <Link to="/campaigns" className="hover:text-white hover:underline">
                  Active Disaster Campaigns
                </Link>
              </li>
              <li>
                <Link to="/transparency" className="hover:text-white hover:underline">
                  Public Transparency Feed
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white hover:underline">
                  Request Essential Supplies
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white hover:underline">
                  Sign In to Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Belagavi Relief Helpline</h3>
            <ul className="space-y-2.5 text-sm text-[#D5DCE2]">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D98324] shrink-0" aria-hidden="true" />
                <span>Central Relief Depot, Club Road, Belagavi 590001</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#D98324] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">+91 831 240 5511</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D98324] shrink-0" aria-hidden="true" />
                <span>helpdesk@sevasetu-belagavi.org</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-[#A9B5C0]">
          © 2026 SevaSetu Humanitarian Relief Portal · Serving Belagavi & North Karnataka
        </div>
      </footer>
    </div>
  );
};
