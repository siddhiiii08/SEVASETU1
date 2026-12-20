import React, { useState } from "react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { LocationButton } from "../../components/LocationButton";
import { usePortal } from "../../context/PortalContext";
import { Beneficiary, Volunteer } from "../../types/models";

export const ProfilePage: React.FC = () => {
  const { currentUser, currentBeneficiary, currentVolunteer, updateProfile, showToast } =
    usePortal();

  const [name, setName] = useState(currentUser?.name || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [address, setAddress] = useState(currentUser?.address || "");
  const [location, setLocation] = useState(currentUser?.location || "");

  // Beneficiary fields
  const [beneficiaryName, setBeneficiaryName] = useState(
    currentBeneficiary?.beneficiaryName || ""
  );
  const [beneficiaryType, setBeneficiaryType] = useState<Beneficiary["beneficiaryType"]>(
    currentBeneficiary?.beneficiaryType || "Individual"
  );

  // Volunteer fields
  const [skills, setSkills] = useState(currentVolunteer?.skills || "");
  const [availability, setAvailability] = useState<Volunteer["availability"]>(
    currentVolunteer?.availability || "Anytime"
  );

  const [saving, setSaving] = useState(false);

  if (!currentUser) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      showToast("error", "Missing details", "Name, phone, and address are required.");
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        location: location.trim(),
        beneficiaryName: beneficiaryName.trim(),
        beneficiaryType,
        skills: skills.trim(),
        availability,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title={currentUser.role === "Volunteer" ? "Availability & Profile" : "My Profile"}
      subtitle={`Account role: ${currentUser.role} · Email: ${currentUser.email}`}
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl bg-white rounded-2xl border border-[#E5DEC9] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-semibold text-[#1F2A33]">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-sm font-semibold text-[#1F2A33]">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-address" className="block text-sm font-semibold text-[#1F2A33]">
            Address
          </label>
          <textarea
            id="prof-address"
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="prof-location" className="block text-sm font-semibold text-[#1F2A33]">
            Location Tag / Coordinates
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="prof-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
            />
            <LocationButton onLocationCaptured={(loc) => setLocation(loc)} />
          </div>
        </div>

        {currentUser.role === "Beneficiary" && (
          <div className="pt-4 border-t border-[#EFE9D8] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-ben-name" className="block text-sm font-semibold text-[#1F2A33]">
                Beneficiary / Organization Name
              </label>
              <input
                id="prof-ben-name"
                type="text"
                value={beneficiaryName}
                onChange={(e) => setBeneficiaryName(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
              />
            </div>

            <div>
              <label htmlFor="prof-ben-type" className="block text-sm font-semibold text-[#1F2A33]">
                Beneficiary Type
              </label>
              <select
                id="prof-ben-type"
                value={beneficiaryType}
                onChange={(e) =>
                  setBeneficiaryType(e.target.value as Beneficiary["beneficiaryType"])
                }
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base bg-white"
              >
                <option value="Individual">Individual</option>
                <option value="Family">Family</option>
                <option value="Old-Age Home">Old-Age Home</option>
                <option value="Orphanage">Orphanage</option>
                <option value="Ashram / Shelter">Ashram / Shelter</option>
                <option value="Village / Rural Community">Village / Rural Community</option>
              </select>
            </div>
          </div>
        )}

        {currentUser.role === "Volunteer" && (
          <div className="pt-4 border-t border-[#EFE9D8] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-vol-skills" className="block text-sm font-semibold text-[#1F2A33]">
                Volunteer Skills & Transport
              </label>
              <input
                id="prof-vol-skills"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
              />
            </div>

            <div>
              <label htmlFor="prof-vol-avail" className="block text-sm font-semibold text-[#1F2A33]">
                Availability
              </label>
              <select
                id="prof-vol-avail"
                value={availability}
                onChange={(e) =>
                  setAvailability(e.target.value as Volunteer["availability"])
                }
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base bg-white"
              >
                <option value="Weekdays">Weekdays</option>
                <option value="Weekends">Weekends</option>
                <option value="Anytime">Anytime</option>
              </select>
            </div>
          </div>
        )}

        <div className="pt-3 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3.5 rounded-xl bg-[#2D5A4A] text-white font-semibold text-base hover:bg-[#214438] min-h-[48px]"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
};
