import React from "react";
import { BeneficiaryType } from "../types/models";

export interface BeneficiaryFormDetails {
  beneficiaryName: string;
  contactPerson: string;
  contactNumber: string;
  address: string;
  age: string;
  gender: string;
  specialNeeds: string;
  numberOfPeople: string;
  numberOfChildren: string;
  numberOfElderly: string;
  numberOfStaff: string;
  rationCardNumber: string;
  registrationNumber: string;
  ageGroups: string;
  village: string;
  panchayat: string;
  taluk: string;
  district: string;
  nearestTown: string;
  population: string;
  households: string;
}

export const EMPTY_BENEFICIARY_DETAILS: BeneficiaryFormDetails = {
  beneficiaryName: "",
  contactPerson: "",
  contactNumber: "",
  address: "",
  age: "",
  gender: "Female",
  specialNeeds: "",
  numberOfPeople: "1",
  numberOfChildren: "0",
  numberOfElderly: "0",
  numberOfStaff: "0",
  rationCardNumber: "",
  registrationNumber: "",
  ageGroups: "",
  village: "",
  panchayat: "",
  taluk: "Belagavi",
  district: "Belagavi",
  nearestTown: "",
  population: "",
  households: "",
};

interface BeneficiarySpecificFieldsProps {
  type: BeneficiaryType;
  values: BeneficiaryFormDetails;
  onChange: (patch: Partial<BeneficiaryFormDetails>) => void;
  errors?: Record<string, string>;
  hideCoreContactAndAddress?: boolean;
}

export const BeneficiarySpecificFields: React.FC<BeneficiarySpecificFieldsProps> = ({
  type,
  values,
  onChange,
  errors = {},
  hideCoreContactAndAddress = false,
}) => {
  const inputCls =
    "mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base focus:border-[#2D5A4A]";

  return (
    <div className="space-y-4">
      {type === "Individual" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Person&apos;s Full Name *
              </label>
              <input
                type="text"
                value={values.beneficiaryName}
                onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                placeholder="e.g., Shantabai Kulkarni"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-[#1F2A33]">Age</label>
                <input
                  type="number"
                  min={1}
                  max={115}
                  value={values.age}
                  onChange={(e) => onChange({ age: e.target.value })}
                  placeholder="68"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1F2A33]">Gender</label>
                <select
                  value={values.gender}
                  onChange={(e) => onChange({ gender: e.target.value })}
                  className={inputCls}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Special Need (Elderly, Disabled, Single Parent, Medical)
            </label>
            <input
              type="text"
              value={values.specialNeeds}
              onChange={(e) => onChange({ specialNeeds: e.target.value })}
              placeholder="e.g., Elderly living alone, diabetic, mobility aid needed"
              className={inputCls}
            />
          </div>
        </>
      )}

      {type === "Family" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Head of Family / Family Name *
              </label>
              <input
                type="text"
                value={values.beneficiaryName}
                onChange={(e) =>
                  onChange({ beneficiaryName: e.target.value, contactPerson: e.target.value })
                }
                placeholder="e.g., Basavaraj Patil Family"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Ration Card / ID Number (Optional)
              </label>
              <input
                type="text"
                value={values.rationCardNumber}
                onChange={(e) => onChange({ rationCardNumber: e.target.value })}
                placeholder="e.g., KA-BLG-441908"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-[#1F2A33]">
                Total Members *
              </label>
              <input
                type="number"
                min={1}
                value={values.numberOfPeople}
                onChange={(e) => onChange({ numberOfPeople: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-[#1F2A33]">
                Children
              </label>
              <input
                type="number"
                min={0}
                value={values.numberOfChildren}
                onChange={(e) => onChange({ numberOfChildren: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-[#1F2A33]">
                Elderly (60+)
              </label>
              <input
                type="number"
                min={0}
                value={values.numberOfElderly}
                onChange={(e) => onChange({ numberOfElderly: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </>
      )}

      {type === "Old-Age Home" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Old-Age Home Name *
              </label>
              <input
                type="text"
                value={values.beneficiaryName}
                onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                placeholder="e.g., Shantiniketan Old Age Home"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Registration Number (Optional)
              </label>
              <input
                type="text"
                value={values.registrationNumber}
                onChange={(e) => onChange({ registrationNumber: e.target.value })}
                placeholder="e.g., KA/BLG/OAH/2018/41"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Contact Person *
              </label>
              <input
                type="text"
                value={values.contactPerson}
                onChange={(e) => onChange({ contactPerson: e.target.value })}
                placeholder="Superintendent / Matron"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Number of Residents *
              </label>
              <input
                type="number"
                min={1}
                value={values.numberOfPeople}
                onChange={(e) => onChange({ numberOfPeople: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Number of Staff
              </label>
              <input
                type="number"
                min={0}
                value={values.numberOfStaff}
                onChange={(e) => onChange({ numberOfStaff: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Special Needs (Medical, Bedridden Residents, Dietary)
            </label>
            <input
              type="text"
              value={values.specialNeeds}
              onChange={(e) => onChange({ specialNeeds: e.target.value })}
              placeholder="e.g., 12 bedridden residents requiring adult diapers, BP/insulin"
              className={inputCls}
            />
          </div>
        </>
      )}

      {type === "Orphanage" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Orphanage / Children&apos;s Home Name *
              </label>
              <input
                type="text"
                value={values.beneficiaryName}
                onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                placeholder="e.g., Balaji Children's Orphanage"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Registration Number (Optional)
              </label>
              <input
                type="text"
                value={values.registrationNumber}
                onChange={(e) => onChange({ registrationNumber: e.target.value })}
                placeholder="e.g., KA/BLG/JJ/2016/12"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Contact Person *
              </label>
              <input
                type="text"
                value={values.contactPerson}
                onChange={(e) => onChange({ contactPerson: e.target.value })}
                placeholder="Warden / Caretaker"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Number of Children *
              </label>
              <input
                type="number"
                min={1}
                value={values.numberOfChildren || values.numberOfPeople}
                onChange={(e) =>
                  onChange({
                    numberOfChildren: e.target.value,
                    numberOfPeople: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Age Groups</label>
              <input
                type="text"
                value={values.ageGroups}
                onChange={(e) => onChange({ ageGroups: e.target.value })}
                placeholder="e.g., 4–15 years"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Special Needs (Education, Nutrition, Infant Care)
            </label>
            <input
              type="text"
              value={values.specialNeeds}
              onChange={(e) => onChange({ specialNeeds: e.target.value })}
              placeholder="e.g., School books, milk powder, iron/nutrition supplements"
              className={inputCls}
            />
          </div>
        </>
      )}

      {type === "Ashram / Shelter" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Ashram / Shelter Name *
              </label>
              <input
                type="text"
                value={values.beneficiaryName}
                onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                placeholder="e.g., Shri Siddharoodha Seva Ashram"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Number of Residents *
              </label>
              <input
                type="number"
                min={1}
                value={values.numberOfPeople}
                onChange={(e) => onChange({ numberOfPeople: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Contact Person *
            </label>
            <input
              type="text"
              value={values.contactPerson}
              onChange={(e) => onChange({ contactPerson: e.target.value })}
              placeholder="Ashram Manager / Trust Secretary"
              className={inputCls}
            />
          </div>
        </>
      )}

      {type === "Village / Rural Community" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Village / Hamlet Name *
              </label>
              <input
                type="text"
                value={values.village || values.beneficiaryName}
                onChange={(e) =>
                  onChange({
                    village: e.target.value,
                    beneficiaryName: `${e.target.value} Gram Community`,
                  })
                }
                placeholder="e.g., Sulebhavi"
                className={inputCls}
              />
              {errors.beneficiaryName && (
                <p className="mt-1 text-xs text-[#B5483A]">{errors.beneficiaryName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Gram Panchayat
              </label>
              <input
                type="text"
                value={values.panchayat}
                onChange={(e) => onChange({ panchayat: e.target.value })}
                placeholder="e.g., Sulebhavi GP"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Taluk</label>
              <input
                type="text"
                value={values.taluk}
                onChange={(e) => onChange({ taluk: e.target.value })}
                placeholder="e.g., Belagavi / Chikkodi"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">District</label>
              <input
                type="text"
                value={values.district}
                onChange={(e) => onChange({ district: e.target.value })}
                placeholder="Belagavi"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">Nearest Town</label>
              <input
                type="text"
                value={values.nearestTown}
                onChange={(e) => onChange({ nearestTown: e.target.value })}
                placeholder="e.g., Sambra / Khanapur"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Village Population
              </label>
              <input
                type="number"
                min={1}
                value={values.population}
                onChange={(e) =>
                  onChange({ population: e.target.value, numberOfPeople: e.target.value })
                }
                placeholder="e.g., 1200"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                No. of Households
              </label>
              <input
                type="number"
                min={1}
                value={values.households}
                onChange={(e) => onChange({ households: e.target.value })}
                placeholder="e.g., 240"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1F2A33]">
                Village Head / Contact *
              </label>
              <input
                type="text"
                value={values.contactPerson}
                onChange={(e) => onChange({ contactPerson: e.target.value })}
                placeholder="Gram Head / ASHA Worker"
                className={inputCls}
              />
            </div>
          </div>
        </>
      )}

      {!hideCoreContactAndAddress && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Contact Phone (Optional for Assisted)
            </label>
            <input
              type="tel"
              value={values.contactNumber}
              onChange={(e) => onChange({ contactNumber: e.target.value })}
              placeholder="+91 98451 22104"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#1F2A33]">
              Landmark / Ward / Address *
            </label>
            <input
              type="text"
              value={values.address}
              onChange={(e) => onChange({ address: e.target.value })}
              placeholder="Street, ward, or nearest landmark"
              className={inputCls}
            />
          </div>
        </div>
      )}
    </div>
  );
};
