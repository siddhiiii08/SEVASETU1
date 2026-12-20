import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PublicLayout } from "../../layouts/PublicLayout";
import { LocationButton } from "../../components/LocationButton";
import { BeneficiaryTypeSelector } from "../../components/BeneficiaryTypeSelector";
import {
  BeneficiarySpecificFields,
  BeneficiaryFormDetails,
  EMPTY_BENEFICIARY_DETAILS,
} from "../../components/BeneficiarySpecificFields";
import { usePortal } from "../../context/PortalContext";
import { getDashboardPathForRole } from "../../components/ProtectedRoute";
import { BeneficiaryType, UserRole } from "../../types/models";
import { normalizeBeneficiaryType } from "../../utils/formatters";

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role");
  const initialTypeParam = searchParams.get("type");
  const campaignIdParam = searchParams.get("campaignId") || "";
  const validInitialRole: UserRole =
    initialRole === "Donor" || initialRole === "Volunteer" ? initialRole : "Beneficiary";

  const { register, showToast } = usePortal();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>(validInitialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState<number>(15.8497);
  const [longitude, setLongitude] = useState<number>(74.4977);

  // Beneficiary type & type-specific details
  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiaryType>(
    initialTypeParam ? normalizeBeneficiaryType(initialTypeParam) : "Individual"
  );
  const [benDetails, setBenDetails] = useState<BeneficiaryFormDetails>(EMPTY_BENEFICIARY_DETAILS);

  // Volunteer extra fields
  const [skills, setSkills] = useState("");
  const [availability, setAvailability] = useState("Anytime");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialRole === "Donor" || initialRole === "Volunteer" || initialRole === "Beneficiary") {
      setRole(initialRole);
    }
  }, [initialRole]);

  useEffect(() => {
    if (initialTypeParam) {
      setBeneficiaryType(normalizeBeneficiaryType(initialTypeParam));
    }
  }, [initialTypeParam]);

  const patchBenDetails = (patch: Partial<BeneficiaryFormDetails>) => {
    setBenDetails((prev) => ({ ...prev, ...patch }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Please enter your full name.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 10) {
      nextErrors.phone = "Please enter a valid 10-digit phone number.";
    }
    if (!address.trim()) {
      nextErrors.address = "Please enter your street, ward, or village address.";
    }
    if (role === "Beneficiary") {
      const resolvedBenName =
        beneficiaryType === "Village / Rural Community"
          ? benDetails.village || benDetails.beneficiaryName
          : benDetails.beneficiaryName || name;
      if (!resolvedBenName.trim()) {
        nextErrors.beneficiaryName = "Please enter the beneficiary, home, or village name.";
      }
    }
    if (role === "Volunteer" && !skills.trim()) {
      nextErrors.skills = "Please list at least one helpful skill (e.g., two-wheeler delivery).";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const resolvedName =
        benDetails.beneficiaryName.trim() ||
        (benDetails.village.trim() ? `${benDetails.village.trim()} Gram Community` : name.trim());

      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        address: address.trim(),
        location: location.trim() || address.trim(),
        latitude,
        longitude,
        role,
        beneficiaryName: resolvedName,
        beneficiaryType,
        contactPerson: benDetails.contactPerson.trim() || name.trim(),
        contactNumber: benDetails.contactNumber.trim() || phone.trim(),
        registrationNumber: benDetails.registrationNumber.trim(),
        rationCardNumber: benDetails.rationCardNumber.trim(),
        age: benDetails.age ? Number(benDetails.age) : 0,
        gender: benDetails.gender,
        numberOfPeople: Number(benDetails.numberOfPeople) || 1,
        numberOfChildren: Number(benDetails.numberOfChildren) || 0,
        numberOfElderly: Number(benDetails.numberOfElderly) || 0,
        numberOfStaff: Number(benDetails.numberOfStaff) || 0,
        ageGroups: benDetails.ageGroups.trim(),
        specialNeeds: benDetails.specialNeeds.trim(),
        village: benDetails.village.trim(),
        panchayat: benDetails.panchayat.trim(),
        taluk: benDetails.taluk.trim(),
        district: benDetails.district.trim(),
        nearestTown: benDetails.nearestTown.trim(),
        population: benDetails.population ? Number(benDetails.population) : 0,
        households: benDetails.households ? Number(benDetails.households) : 0,
        skills: skills.trim(),
        availability,
      });

      if (campaignIdParam && user.role === "Beneficiary") {
        navigate(`/beneficiary/new-request?campaignId=${campaignIdParam}`);
      } else {
        navigate(getDashboardPathForRole(user.role));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to complete registration.";
      showToast("error", "Registration failed", msg);
      setErrors({ form: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-[#1F2A33]">Create an Account</h1>
          <p className="mt-2 text-base text-[#52606D]">
            Register as a Beneficiary (individual, family, care home, or village), as a Donor to
            contribute supplies, or as a Volunteer to deliver aid.
          </p>
          {campaignIdParam && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#FCECE9] border border-[#B5483A]/30 text-sm text-[#8E2F23] font-medium">
              After creating your Beneficiary account, you will be taken directly to the priority
              disaster relief request form.
            </div>
          )}

          {errors.form && (
            <div className="mt-5 p-4 rounded-xl bg-[#FCECE9] border border-[#B5483A]/40 text-sm text-[#8E2F23]">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
            {/* Role Selector */}
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33] mb-2">
                How would you like to use this portal?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(["Beneficiary", "Donor", "Volunteer"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    aria-pressed={role === r}
                    className={`p-4 rounded-xl border-2 text-left transition-colors min-h-[56px] ${
                      role === r
                        ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                        : "border-[#D8D0BC] bg-[#FBF7F0] text-[#1F2A33] hover:border-[#2D5A4A]/50"
                    }`}
                  >
                    <p className="text-base font-bold">{r}</p>
                    <p className="text-xs text-[#52606D] mt-0.5">
                      {r === "Beneficiary"
                        ? "Need essentials"
                        : r === "Donor"
                        ? "Donate items"
                        : "Deliver supplies"}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {role === "Beneficiary" && (
              <div className="p-5 rounded-2xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[#1F2A33]">
                    1. Choose Your Beneficiary Category *
                  </h2>
                  <p className="text-xs text-[#52606D] mt-0.5 mb-3">
                    We tailor quantity estimates and delivery verification to your category.
                  </p>
                  <BeneficiaryTypeSelector
                    value={beneficiaryType}
                    onChange={(nextType) => {
                      setBeneficiaryType(nextType);
                      if (nextType === "Individual") patchBenDetails({ numberOfPeople: "1" });
                      else if (nextType === "Family") patchBenDetails({ numberOfPeople: "4" });
                      else if (nextType === "Old-Age Home") patchBenDetails({ numberOfPeople: "35" });
                      else if (nextType === "Orphanage") patchBenDetails({ numberOfPeople: "30", numberOfChildren: "30" });
                      else if (nextType === "Ashram / Shelter") patchBenDetails({ numberOfPeople: "45" });
                      else patchBenDetails({ numberOfPeople: "200" });
                    }}
                  />
                </div>

                <div className="pt-3 border-t border-[#E5DEC9]">
                  <h3 className="text-base font-bold text-[#1F2A33] mb-3">
                    {beneficiaryType} Details
                  </h3>
                  <BeneficiarySpecificFields
                    type={beneficiaryType}
                    values={benDetails}
                    onChange={patchBenDetails}
                    errors={errors}
                    hideCoreContactAndAddress
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-semibold text-[#1F2A33]">
                  Your Full Name (Account Holder) *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Shantabai Kulkarni"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
                />
                {errors.name && <p className="mt-1 text-xs text-[#B5483A]">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-semibold text-[#1F2A33]">
                  Phone Number *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98451 22104"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
                />
                {errors.phone && <p className="mt-1 text-xs text-[#B5483A]">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-[#1F2A33]">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
              />
              {errors.email && <p className="mt-1 text-xs text-[#B5483A]">{errors.email}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="reg-pass" className="block text-sm font-semibold text-[#1F2A33]">
                  Password *
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-[#B5483A]">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-cpass" className="block text-sm font-semibold text-[#1F2A33]">
                  Confirm Password *
                </label>
                <input
                  id="reg-cpass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#B5483A]">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-address" className="block text-sm font-semibold text-[#1F2A33]">
                Full Address *
              </label>
              <textarea
                id="reg-address"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Building, Street, Village, City, PIN"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
              />
              {errors.address && <p className="mt-1 text-xs text-[#B5483A]">{errors.address}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="reg-location" className="block text-sm font-semibold text-[#1F2A33]">
                Location / GPS Coordinates (Optional)
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="reg-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ward, Village, or GPS coordinates"
                  className="flex-1 px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]"
                />
                <LocationButton
                  onLocationCaptured={(loc, coords) => {
                    setLocation(loc);
                    if (coords) {
                      setLatitude(coords.lat);
                      setLongitude(coords.lng);
                    }
                  }}
                />
              </div>
            </div>

            {role === "Volunteer" && (
              <div className="p-5 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-4">
                <h2 className="text-lg font-semibold text-[#1F2A33]">Volunteer Availability</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="vol-skills"
                      className="block text-sm font-semibold text-[#1F2A33]"
                    >
                      Skills & Transport *
                    </label>
                    <input
                      id="vol-skills"
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="e.g., Two-wheeler, First Aid, Kannada"
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                    />
                    {errors.skills && (
                      <p className="mt-1 text-xs text-[#B5483A]">{errors.skills}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vol-avail"
                      className="block text-sm font-semibold text-[#1F2A33]"
                    >
                      Availability *
                    </label>
                    <select
                      id="vol-avail"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                    >
                      <option value="Weekdays">Weekdays</option>
                      <option value="Weekends">Weekends</option>
                      <option value="Anytime">Anytime</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-xl bg-[#2D5A4A] text-white text-base font-semibold hover:bg-[#214438] transition-colors min-h-[52px] disabled:opacity-60"
            >
              {submitting ? "Creating your account..." : `Register as ${role}`}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#52606D]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#2D5A4A] underline underline-offset-4">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
};
