import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Utensils,
  Droplets,
  Pill,
  Shirt,
  BedDouble,
  ArrowRight,
  HeartHandshake,
  ShieldCheck,
  Truck,
  MapPin,
  Clock,
} from "lucide-react";
import { PublicLayout } from "../../layouts/PublicLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { VerifiedCampaignCard } from "../../components/VerifiedCampaignCard";
import { ACTIVE_VERIFIED_CAMPAIGNS } from "../../data/verifiedCampaigns";
import { BENEFICIARY_CATEGORY_CARDS } from "../../components/BeneficiaryTypeSelector";
import { usePortal } from "../../context/PortalContext";
import { daysRemaining } from "../../utils/formatters";

const HERO_IMG = "/src/assets/images/hero_relief_distribution_1797145896583.jpg";
const DEPOT_IMG = "/src/assets/images/supply_depot_care_1797145898245.jpg";

export const HomePage: React.FC = () => {
  const { tr, publicStats, campaigns, currentUser } = usePortal();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [depotImgFailed, setDepotImgFailed] = useState(false);

  const deliveredCount = publicStats.requestsDelivered + 420;
  const donationsCount = publicStats.totalDonations + 310;
  const activeVolunteersCount = publicStats.totalVolunteers + 58;
  const peopleHelpedCount = 1840 + deliveredCount;

  const activeCampaigns = campaigns.filter((c) => c.status === "Active");

  const steps = [
    {
      num: "01",
      title: tr("step1"),
      desc: "Families, care homes, or community leaders submit needs by typing, speaking, or pinning on the map.",
    },
    {
      num: "02",
      title: tr("step2"),
      desc: "NGO coordinators check urgency, prioritize disaster requests, and verify location details quickly.",
    },
    {
      num: "03",
      title: tr("step3"),
      desc: "Available food, water, medicine, or blanket stock is matched from the nearest collection center.",
    },
    {
      num: "04",
      title: tr("step4"),
      desc: "Verified local volunteers collect assigned supplies and navigate directly to the doorstep.",
    },
    {
      num: "05",
      title: tr("step5"),
      desc: "Every request moves through a clear timeline so families know exactly when help arrives.",
    },
  ];

  const essentials = [
    {
      name: "Food & Dry Rations",
      detail: "Rice, wheat flour, lentils, cooking oil, and infant nutrition packs.",
      icon: Utensils,
    },
    {
      name: "Clean Drinking Water",
      detail: "20-litre sealed purified water cans and emergency hydration packs.",
      icon: Droplets,
    },
    {
      name: "Essential Medicines",
      detail: "Chronic care tablets, ORS, fever relief, and first-aid dressing kits.",
      icon: Pill,
    },
    {
      name: "Clothing & Blankets",
      detail: "Clean cotton garments, school sweaters, and heavy woollen blankets.",
      icon: Shirt,
    },
  ];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#2D5A4A]">
              Belagavi & North Karnataka Relief Network
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-bold text-[#1F2A33] leading-[1.12] tracking-tight">
              {tr("heroHeadline")}
            </h1>
            <p className="mt-5 text-lg text-[#52606D] leading-relaxed max-w-xl">
              {tr("heroSubhead")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register?role=Beneficiary"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#2D5A4A] text-white text-base font-semibold hover:bg-[#214438] transition-colors min-h-[52px]"
              >
                <span>{tr("ctaRequestHelp")}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
              <Link
                to="/campaigns"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#FDF3E4] border-2 border-[#D98324] text-[#7A440B] text-base font-semibold hover:bg-[#FBE6C5] transition-colors min-h-[52px]"
              >
                <span>{tr("ctaDonateNow")}</span>
              </Link>
            </div>

            <p className="mt-5 text-sm text-[#52606D]">
              Already registered?{" "}
              <Link to="/login" className="font-semibold text-[#2D5A4A] underline underline-offset-4">
                Sign in with demo accounts or your email
              </Link>{" "}
              ·{" "}
              <Link
                to="/transparency"
                className="font-semibold text-[#2D5A4A] underline underline-offset-4"
              >
                View public distribution feed
              </Link>
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#E8F0EC]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMG}
                  alt="Volunteers distributing food grain sacks, drinking water cans, and warm blankets to families in Belagavi"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <HeartHandshake className="w-16 h-16 text-[#2D5A4A]" aria-hidden="true" />
                  <p className="mt-4 text-lg font-heading font-semibold text-[#1F2A33]">
                    Community Essentials Distribution
                  </p>
                  <p className="mt-1 text-sm text-[#52606D]">
                    Belagavi Central Relief Courtyard
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Impact Strip adjacent to hero */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-5">
            <p className="text-3xl font-bold text-[#2D5A4A] tabular-nums">{deliveredCount}+</p>
            <p className="mt-1 text-sm font-medium text-[#52606D]">Requests fulfilled</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-5">
            <p className="text-3xl font-bold text-[#D98324] tabular-nums">{donationsCount}+</p>
            <p className="mt-1 text-sm font-medium text-[#52606D]">Donations received</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-5">
            <p className="text-3xl font-bold text-[#1F2A33] tabular-nums">
              {activeVolunteersCount}
            </p>
            <p className="mt-1 text-sm font-medium text-[#52606D]">Active volunteers</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-5">
            <p className="text-3xl font-bold text-[#2D5A4A] tabular-nums">{peopleHelpedCount}+</p>
            <p className="mt-1 text-sm font-medium text-[#52606D]">People helped across wards</p>
          </div>
        </div>
      </section>

      {/* Request Help by Beneficiary Category */}
      <section aria-labelledby="who-can-request-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <h2 id="who-can-request-heading" className="text-3xl font-bold text-[#1F2A33]">
              Request Help for Yourself, Your Home, or Your Village
            </h2>
            <p className="mt-2 text-base text-[#52606D]">
              Select your category to register or request bulk essentials tailored to your household,
              care home, or rural community.
            </p>
          </div>
          <Link
            to="/register?role=Beneficiary"
            className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
          >
            <span>Open Beneficiary Registration</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BENEFICIARY_CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            const targetUrl =
              currentUser?.role === "Beneficiary"
                ? `/beneficiary/new-request?type=${encodeURIComponent(card.type)}`
                : `/register?role=Beneficiary&type=${encodeURIComponent(card.type)}`;
            return (
              <Link
                key={card.type}
                to={targetUrl}
                className="rounded-2xl border border-[#E5DEC9] bg-white p-5 hover:border-[#2D5A4A] transition-colors flex items-start gap-4 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#E8F0EC] text-[#2D5A4A] flex items-center justify-center shrink-0 group-hover:bg-[#2D5A4A] group-hover:text-white transition-colors">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#1F2A33]">{card.title}</h3>
                    <ArrowRight className="w-4 h-4 text-[#2D5A4A] shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-sm text-[#52606D] mt-1 leading-snug">{card.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Active Disasters Section */}
      <section aria-labelledby="active-disasters-heading" className="bg-white border-y border-[#E5DEC9] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 id="active-disasters-heading" className="text-3xl font-bold text-[#1F2A33]">
                Active Disasters & Relief Campaigns
              </h2>
              <p className="mt-2 text-base text-[#52606D]">
                Donate supplies quickly without full registration, or submit a priority relief
                request if your family is in an affected area.
              </p>
            </div>
            <Link
              to="/campaigns"
              className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
            >
              <span>All disaster campaigns</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeCampaigns.slice(0, 3).map((camp) => {
              const totalTarget = camp.neededItems.reduce((s, i) => s + i.targetQuantity, 0) || 1;
              const totalRec = camp.neededItems.reduce((s, i) => s + i.receivedQuantity, 0);
              const pct = Math.min(100, Math.round((totalRec / totalTarget) * 100));
              const daysLeft = daysRemaining(camp.endDate);

              return (
                <article
                  key={camp._id}
                  className="rounded-2xl border border-[#E5DEC9] bg-[#FBF7F0] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] bg-[#E8F0EC] overflow-hidden">
                      <img
                        src={camp.bannerImage}
                        alt={camp.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#52606D]">
                          {camp.disasterType} · {camp.area}
                        </span>
                        <StatusBadge status={camp.urgency} />
                      </div>
                      <h3 className="text-xl font-bold text-[#1F2A33] leading-snug">
                        {camp.title}
                      </h3>
                      <p className="text-sm text-[#52606D] line-clamp-2">{camp.description}</p>

                      {/* Progress Bar */}
                      <div className="pt-1 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#2D5A4A] tabular-nums">{pct}% fulfilled</span>
                          <span className="text-[#52606D] inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {daysLeft} days left
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#E5DEC9] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full bg-[#2D5A4A] rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                    <Link
                      to={`/campaigns/${camp._id}`}
                      className="flex-1 text-center py-3 px-4 rounded-xl bg-[#D98324] text-white text-sm font-bold hover:bg-[#B86D1B] transition-colors"
                    >
                      Donate Now
                    </Link>
                    <Link
                      to={`/beneficiary/new-request?campaignId=${camp._id}`}
                      className="py-3 px-4 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-sm font-semibold hover:bg-[#E8F0EC] transition-colors whitespace-nowrap"
                    >
                      Need Help
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {ACTIVE_VERIFIED_CAMPAIGNS.length > 0 && (
            <div className="mt-12 pt-10 border-t border-[#E5DEC9]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h3 className="text-2xl font-bold text-[#1F2A33]">
                    Verified Partner Relief Campaigns
                  </h3>
                  <p className="mt-1.5 text-sm text-[#52606D]">
                    External relief appeals verified as active and accepting donations via their
                    official organization pages. Unavailable metrics are marked &ldquo;Not
                    available.&rdquo;
                  </p>
                </div>
                <Link
                  to="/campaigns"
                  className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
                >
                  <span>View verification status</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                {ACTIVE_VERIFIED_CAMPAIGNS.map((camp) => (
                  <VerifiedCampaignCard key={camp.slug} campaign={camp} variant="home" />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How It Works (5 steps) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold text-[#1F2A33]">{tr("howItWorksTitle")}</h2>
          <p className="mt-2 text-base text-[#52606D]">
            Five transparent steps from the moment a family asks for support to verified doorstep
            delivery.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {steps.map((s) => (
            <div
              key={s.num}
              className="rounded-xl border border-[#E5DEC9] bg-white p-5 flex flex-col"
            >
              <span className="text-sm font-mono font-semibold text-[#D98324]">{s.num}.</span>
              <h3 className="mt-2 text-lg font-semibold text-[#1F2A33]">{s.title}</h3>
              <p className="mt-2 text-sm text-[#52606D] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Essentials & Depot Proof */}
      <section id="essentials" className="bg-white border-y border-[#E5DEC9] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#E8F0EC] aspect-[4/3]">
                {!depotImgFailed ? (
                  <img
                    src={DEPOT_IMG}
                    alt="Organized relief depot shelves with first-aid medicine kits, drinking water bottles, rice bags, and blankets"
                    referrerPolicy="no-referrer"
                    onError={() => setDepotImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <BedDouble className="w-12 h-12 text-[#2D5A4A]" aria-hidden="true" />
                    <p className="mt-3 font-heading font-semibold text-[#1F2A33]">
                      Central Supply Depot
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-3xl font-bold text-[#1F2A33]">{tr("essentialsTitle")}</h2>
              <p className="mt-2 text-base text-[#52606D]">
                Donated items are inspected, logged into central inventory, and allocated by urgency
                so elderly residents, children, and rural households receive dependable care.
              </p>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {essentials.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.name}
                      className="rounded-xl border border-[#E5DEC9] bg-[#FBF7F0] p-5 flex items-start gap-4"
                    >
                      <div className="p-3 rounded-xl bg-[#E8F0EC] text-[#2D5A4A] shrink-0">
                        <Icon className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[#1F2A33]">{item.name}</h3>
                        <p className="mt-1 text-sm text-[#52606D] leading-snug">{item.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SDG Alignment */}
      <section className="bg-[#2D5A4A] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold text-white">{tr("sdgTitle")}</h2>
            <p className="mt-2 text-base text-[#E8F0EC]">
              Every verified delivery contributes directly to measurable local resilience.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-white/10 border border-white/15 p-6">
              <p className="text-xs font-mono font-semibold text-[#F6C88B]">SDG 02</p>
              <h3 className="mt-2 text-xl font-semibold text-white">Zero Hunger</h3>
              <p className="mt-2 text-sm text-[#E8F0EC] leading-relaxed">
                Direct ration distribution to vulnerable families, orphanages, and rural Gram
                Panchayats without middlemen delays.
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-6">
              <p className="text-xs font-mono font-semibold text-[#F6C88B]">SDG 01</p>
              <h3 className="mt-2 text-xl font-semibold text-white">No Poverty</h3>
              <p className="mt-2 text-sm text-[#E8F0EC] leading-relaxed">
                Dignified emergency clothing, warm winter blankets, and solar lighting support during
                household hardship.
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-6">
              <p className="text-xs font-mono font-semibold text-[#F6C88B]">SDG 03</p>
              <h3 className="mt-2 text-xl font-semibold text-white">Good Health & Well-being</h3>
              <p className="mt-2 text-sm text-[#E8F0EC] leading-relaxed">
                Priority medicine packs and clean drinking water cans delivered to senior citizens
                and care homes.
              </p>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-sm text-[#E8F0EC]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#F6C88B]" aria-hidden="true" />
                NGO Verified Requests
              </span>
              <span className="inline-flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#F6C88B]" aria-hidden="true" />
                Doorstep Volunteer Delivery
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#F6C88B]" aria-hidden="true" />
                OpenStreetMap & Voice Assisted
              </span>
            </div>

            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-[#D98324] text-white font-semibold text-sm hover:bg-[#B86D1B] transition-colors whitespace-nowrap"
            >
              Open Portal Demo
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
