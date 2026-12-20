import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  MapPin,
  Users,
  Plus,
  Trash2,
  Camera,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Wifi,
  WifiOff,
  Save,
  Send,
  Calculator,
  UserPlus,
  Search,
  AlertTriangle,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { LeafletMapPicker } from "../../components/LeafletMapPicker";
import { BeneficiaryTypeSelector } from "../../components/BeneficiaryTypeSelector";
import {
  BeneficiarySpecificFields,
  BeneficiaryFormDetails,
  EMPTY_BENEFICIARY_DETAILS,
} from "../../components/BeneficiarySpecificFields";
import { VoiceInputButton } from "../../components/VoiceInputButton";
import { usePortal } from "../../context/PortalContext";
import {
  BeneficiaryType,
  FieldSurvey,
  SurveyHouseholdEntry,
  SurveyItemNeeded,
  UrgencyLevel,
} from "../../types/models";
import {
  RESOURCE_TYPES,
  SITUATION_FLAGS,
  suggestQuantityForBeneficiary,
} from "../../utils/formatters";

const STEPS = [
  { num: 1, label: "Where" },
  { num: 2, label: "Who" },
  { num: 3, label: "Needs" },
  { num: 4, label: "Notes & Photo" },
  { num: 5, label: "Review" },
];

const SURVEY_AUTOSAVE_KEY = "sevasetu_survey_autosave";

export const NewFieldSurveyPage: React.FC = () => {
  const { surveyId } = useParams();
  const [searchParams] = useSearchParams();
  const visitIdParam = searchParams.get("visitId") || "";
  const navigate = useNavigate();

  const {
    currentUser,
    currentVolunteer,
    villages,
    fieldVisits,
    fieldSurveys,
    beneficiaries,
    isOnline,
    offlineTestMode,
    setOfflineTestMode,
    createVillage,
    registerAssistedBeneficiary,
    submitFieldSurvey,
    showToast,
  } = usePortal();

  const existingSurvey = surveyId ? fieldSurveys.find((s) => s._id === surveyId) : undefined;
  const linkedVisit = visitIdParam
    ? fieldVisits.find((v) => v._id === visitIdParam)
    : existingSurvey?.visitId
    ? fieldVisits.find((v) => v._id === existingSurvey.visitId)
    : undefined;

  const autosaved = useMemo(() => {
    if (surveyId || visitIdParam) return null;
    try {
      const raw = window.localStorage.getItem(SURVEY_AUTOSAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [surveyId, visitIdParam]);

  const [restoredBanner, setRestoredBanner] = useState<boolean>(Boolean(autosaved));
  const [step, setStep] = useState<number>(autosaved?.step || 1);

  // Step 1: Where
  const [visitId, setVisitId] = useState(
    existingSurvey?.visitId || visitIdParam || autosaved?.visitId || ""
  );
  const [villageId, setVillageId] = useState<string>(
    existingSurvey?.villageId || linkedVisit?.villageId || autosaved?.villageId || villages[0]?._id || ""
  );
  const [villageName, setVillageName] = useState(
    existingSurvey?.villageName || linkedVisit?.targetName || autosaved?.villageName || villages[0]?.name || ""
  );
  const [taluk, setTaluk] = useState(
    existingSurvey?.taluk || linkedVisit?.taluk || autosaved?.taluk || villages[0]?.taluk || "Belagavi"
  );
  const [district, setDistrict] = useState(
    existingSurvey?.district || linkedVisit?.district || autosaved?.district || "Belagavi"
  );
  const [contactPerson, setContactPerson] = useState(
    existingSurvey?.contactPerson || autosaved?.contactPerson || villages[0]?.contactPerson || ""
  );
  const [phone, setPhone] = useState(
    existingSurvey?.phone || autosaved?.phone || villages[0]?.phone || ""
  );
  const [latitude, setLatitude] = useState(
    existingSurvey?.latitude || linkedVisit?.latitude || autosaved?.latitude || villages[0]?.latitude || 15.8497
  );
  const [longitude, setLongitude] = useState(
    existingSurvey?.longitude || linkedVisit?.longitude || autosaved?.longitude || villages[0]?.longitude || 74.4977
  );

  // Inline new village modal/drawer toggle
  const [showNewVillageBox, setShowNewVillageBox] = useState(false);
  const [newVilName, setNewVilName] = useState("");
  const [newVilTaluk, setNewVilTaluk] = useState("Belagavi");
  const [newVilPop, setNewVilPop] = useState("800");
  const [newVilHH, setNewVilHH] = useState("160");

  // Step 2: Who
  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiaryType>(
    existingSurvey?.beneficiaryType || autosaved?.beneficiaryType || "Family"
  );
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string>(
    existingSurvey?.beneficiaryId || linkedVisit?.beneficiaryId || autosaved?.selectedBeneficiaryId || ""
  );
  const [beneficiaryName, setBeneficiaryName] = useState(
    existingSurvey?.beneficiaryName || autosaved?.beneficiaryName || ""
  );
  const [benSearch, setBenSearch] = useState("");
  const [showAssistedForm, setShowAssistedForm] = useState(false);
  const [assistedDetails, setAssistedDetails] = useState<BeneficiaryFormDetails>({
    ...EMPTY_BENEFICIARY_DETAILS,
    village: villageName,
    taluk,
    district,
  });

  // Multiple households during village visit
  const [households, setHouseholds] = useState<SurveyHouseholdEntry[]>(
    existingSurvey?.households || autosaved?.households || []
  );
  const [hhHeadName, setHhHeadName] = useState("");
  const [hhMembers, setHhMembers] = useState("4");
  const [hhChildren, setHhChildren] = useState("1");
  const [hhElderly, setHhElderly] = useState("1");
  const [hhPhone, setHhPhone] = useState("");
  const [hhItemType, setHhItemType] = useState("Food");
  const [hhItemQty, setHhItemQty] = useState("4");

  // Step 3: Needs
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>(() => {
    if (existingSurvey?.itemsNeeded?.length) {
      const map: Record<string, number> = {};
      existingSurvey.itemsNeeded.forEach((i) => {
        map[i.itemName] = i.quantity;
      });
      return map;
    }
    if (autosaved?.selectedItems) {
      return autosaved.selectedItems as Record<string, number>;
    }
    return { Food: 6, "Drinking Water": 6 };
  });
  const [peopleAffected, setPeopleAffected] = useState<number>(
    existingSurvey?.peopleAffected || autosaved?.peopleAffected || 10
  );
  const [durationDays, setDurationDays] = useState<number>(
    existingSurvey?.durationDays || autosaved?.durationDays || 7
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>(
    existingSurvey?.urgency || autosaved?.urgency || "Urgent"
  );

  // Step 4: Situation, Voice, Photo, Consent
  const [situationFlags, setSituationFlags] = useState<string[]>(
    existingSurvey?.situationFlags || autosaved?.situationFlags || []
  );
  const [notes, setNotes] = useState<string>(existingSurvey?.notes || autosaved?.notes || "");
  const [voiceTranscript, setVoiceTranscript] = useState<string>(
    existingSurvey?.voiceTranscript || autosaved?.voiceTranscript || ""
  );
  const [voiceLang, setVoiceLang] = useState<"en" | "kn" | "hi">("kn");
  const [photos, setPhotos] = useState<string[]>(
    existingSurvey?.photos || autosaved?.photos || []
  );
  const [consentGiven, setConsentGiven] = useState<boolean>(
    existingSurvey?.consentGiven || autosaved?.consentGiven || false
  );

  const [submitting, setSubmitting] = useState(false);
  const [savedSurvey, setSavedSurvey] = useState<FieldSurvey | null>(null);

  // Auto-save in-progress offline survey data continuously to device localStorage
  useEffect(() => {
    if (surveyId || savedSurvey) return;
    try {
      window.localStorage.setItem(
        SURVEY_AUTOSAVE_KEY,
        JSON.stringify({
          step,
          visitId,
          villageId,
          villageName,
          taluk,
          district,
          contactPerson,
          phone,
          latitude,
          longitude,
          beneficiaryType,
          selectedBeneficiaryId,
          beneficiaryName,
          households,
          selectedItems,
          peopleAffected,
          durationDays,
          urgency,
          situationFlags,
          notes,
          voiceTranscript,
          photos,
          consentGiven,
        })
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    surveyId,
    savedSurvey,
    step,
    visitId,
    villageId,
    villageName,
    taluk,
    district,
    contactPerson,
    phone,
    latitude,
    longitude,
    beneficiaryType,
    selectedBeneficiaryId,
    beneficiaryName,
    households,
    selectedItems,
    peopleAffected,
    durationDays,
    urgency,
    situationFlags,
    notes,
    voiceTranscript,
    photos,
    consentGiven,
  ]);

  // Sync village info when picking a village from dropdown (if creating fresh)
  const handleSelectVillage = (nextVid: string) => {
    setVillageId(nextVid);
    const v = villages.find((item) => item._id === nextVid);
    if (v) {
      setVillageName(v.name);
      setTaluk(v.taluk);
      setDistrict(v.district);
      setContactPerson(v.contactPerson);
      setPhone(v.phone);
      setLatitude(v.latitude);
      setLongitude(v.longitude);
    }
  };

  useEffect(() => {
    if (linkedVisit && !existingSurvey) {
      if (linkedVisit.villageId) {
        handleSelectVillage(linkedVisit.villageId);
      } else {
        setVillageName(linkedVisit.targetName);
        setTaluk(linkedVisit.taluk || "Belagavi");
        setDistrict(linkedVisit.district || "Belagavi");
        setLatitude(linkedVisit.latitude);
        setLongitude(linkedVisit.longitude);
      }
      if (linkedVisit.beneficiaryId) {
        const ben = beneficiaries.find((b) => b._id === linkedVisit.beneficiaryId);
        if (ben) {
          setSelectedBeneficiaryId(ben._id);
          setBeneficiaryType(ben.beneficiaryType);
          setBeneficiaryName(ben.beneficiaryName);
          setContactPerson(ben.contactPerson || ben.beneficiaryName);
          setPhone(ben.contactNumber);
          setPeopleAffected(ben.numberOfPeople || 20);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedVisit?._id]);

  const filteredBeneficiaries = useMemo(() => {
    const q = benSearch.trim().toLowerCase();
    return beneficiaries
      .filter((b) => b.beneficiaryType === beneficiaryType || !q)
      .filter(
        (b) =>
          !q ||
          b.beneficiaryName.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.contactNumber.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [beneficiaries, beneficiaryType, benSearch]);

  const villageHouseholdTotals = useMemo(() => {
    const totalHH = households.length;
    const totalPeople = households.reduce((sum, h) => sum + h.membersCount, 0);
    const totalItems = households.reduce(
      (sum, h) => sum + h.itemsNeeded.reduce((s, i) => s + i.quantity, 0),
      0
    );
    return { totalHH, totalPeople, totalItems };
  }, [households]);

  const handleSaveNewVillage = async () => {
    if (!newVilName.trim()) {
      showToast("error", "Village name required");
      return;
    }
    const created = await createVillage({
      name: newVilName.trim(),
      taluk: newVilTaluk.trim() || "Belagavi",
      district: district || "Belagavi",
      population: Number(newVilPop) || 500,
      households: Number(newVilHH) || 100,
      contactPerson: contactPerson || "Village Coordinator",
      phone: phone || "",
      latitude,
      longitude,
    });
    handleSelectVillage(created._id);
    setShowNewVillageBox(false);
    setNewVilName("");
  };

  const handleCreateAssisted = async () => {
    const resolvedName =
      assistedDetails.beneficiaryName.trim() ||
      (assistedDetails.village.trim() ? `${assistedDetails.village.trim()} Community` : "");
    if (!resolvedName) {
      showToast("error", "Enter name", "Please enter the person, family, or home name.");
      return;
    }
    const created = await registerAssistedBeneficiary({
      beneficiaryName: resolvedName,
      beneficiaryType,
      address: assistedDetails.address.trim() || `${villageName}, ${taluk}, ${district}`,
      contactNumber: assistedDetails.contactNumber.trim() || "Assisted — No Phone",
      contactPerson: assistedDetails.contactPerson.trim() || resolvedName,
      age: assistedDetails.age ? Number(assistedDetails.age) : undefined,
      gender: assistedDetails.gender,
      numberOfPeople: Number(assistedDetails.numberOfPeople) || 1,
      numberOfChildren: Number(assistedDetails.numberOfChildren) || 0,
      numberOfElderly: Number(assistedDetails.numberOfElderly) || 0,
      numberOfStaff: assistedDetails.numberOfStaff
        ? Number(assistedDetails.numberOfStaff)
        : undefined,
      rationCardNumber: assistedDetails.rationCardNumber || undefined,
      registrationNumber: assistedDetails.registrationNumber || undefined,
      ageGroups: assistedDetails.ageGroups || undefined,
      specialNeeds: assistedDetails.specialNeeds || undefined,
      village: assistedDetails.village || villageName,
      villageId: villageId || undefined,
      panchayat: assistedDetails.panchayat || undefined,
      taluk: assistedDetails.taluk || taluk,
      district: assistedDetails.district || district,
      nearestTown: assistedDetails.nearestTown || undefined,
      population: assistedDetails.population ? Number(assistedDetails.population) : undefined,
      households: assistedDetails.households ? Number(assistedDetails.households) : undefined,
      latitude,
      longitude,
    });
    setSelectedBeneficiaryId(created._id);
    setBeneficiaryName(created.beneficiaryName);
    setPeopleAffected(created.numberOfPeople || 1);
    setShowAssistedForm(false);
  };

  const handleAddHousehold = () => {
    if (!hhHeadName.trim()) {
      showToast("error", "Enter head of household name");
      return;
    }
    const members = Math.max(1, Number(hhMembers) || 1);
    const qty = Math.max(1, Number(hhItemQty) || 1);
    const entry: SurveyHouseholdEntry = {
      id: `hh_${Date.now().toString().slice(-5)}`,
      headName: hhHeadName.trim(),
      membersCount: members,
      childrenCount: Math.max(0, Number(hhChildren) || 0),
      elderlyCount: Math.max(0, Number(hhElderly) || 0),
      phone: hhPhone.trim() || undefined,
      itemsNeeded: [{ itemName: hhItemType, quantity: qty }],
    };
    const nextHouseholds = [...households, entry];
    setHouseholds(nextHouseholds);

    // Roll up into main survey totals cleanly
    const sumPeople = nextHouseholds.reduce((s, h) => s + h.membersCount, 0);
    setPeopleAffected(sumPeople);
    setSelectedItems((prev) => ({
      ...prev,
      [hhItemType]: (prev[hhItemType] || 0) + qty,
    }));
    if (!beneficiaryName.trim()) {
      setBeneficiaryName(`${villageName || "Village"} (${nextHouseholds.length} Households)`);
    }

    setHhHeadName("");
    setHhPhone("");
  };

  const toggleItem = (itemName: string) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (next[itemName] !== undefined) {
        delete next[itemName];
      } else {
        const sug = suggestQuantityForBeneficiary(itemName, peopleAffected, durationDays);
        next[itemName] = sug.quantity;
      }
      return next;
    });
  };

  const applyAutoSuggestAll = () => {
    setSelectedItems((prev) => {
      const next: Record<string, number> = {};
      const keys = Object.keys(prev).length > 0 ? Object.keys(prev) : ["Food", "Drinking Water"];
      keys.forEach((k) => {
        next[k] = suggestQuantityForBeneficiary(k, peopleAffected, durationDays).quantity;
      });
      return next;
    });
    showToast("info", "Updated quantities", `Calculated for ${peopleAffected} people × ${durationDays} days.`);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const itemsList: SurveyItemNeeded[] = Object.entries(selectedItems)
    .filter(([, qty]) => qty > 0)
    .map(([itemName, quantity]) => ({ itemName, quantity }));

  const handleSaveOrSubmit = async (mode: "draft" | "submit") => {
    if (mode === "submit") {
      if (!villageName.trim()) {
        showToast("error", "Village or location required");
        setStep(1);
        return;
      }
      if (itemsList.length === 0) {
        showToast("error", "Select at least one essential item");
        setStep(3);
        return;
      }
      if (!consentGiven) {
        showToast("error", "Consent required", "Confirm that the villager agreed to share details.");
        setStep(4);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await submitFieldSurvey(
        {
          _id: existingSurvey?._id,
          visitId: visitId || fieldVisits[0]?._id || "VIS-ADHOC",
          volunteerId: currentVolunteer?._id || currentUser?._id || "vol_01",
          villageId: villageId || null,
          beneficiaryId: selectedBeneficiaryId || null,
          beneficiaryType,
          beneficiaryName:
            beneficiaryName.trim() ||
            (households.length > 0
              ? `${villageName} (${households.length} Households)`
              : `${villageName} Outreach`),
          villageName: villageName.trim() || "Field Location",
          taluk: taluk.trim() || "Belagavi",
          district: district.trim() || "Belagavi",
          contactPerson: contactPerson.trim() || "Villager Representative",
          phone: phone.trim() || "Assisted — No Phone",
          households,
          itemsNeeded: itemsList,
          peopleAffected,
          durationDays,
          urgency,
          situationFlags,
          notes: notes.trim(),
          voiceTranscript: voiceTranscript.trim(),
          photos,
          latitude,
          longitude,
          consentGiven,
        },
        mode
      );
      try {
        window.localStorage.removeItem(SURVEY_AUTOSAVE_KEY);
      } catch {
        // Ignore storage errors cleanly
      }
      setRestoredBanner(false);
      setSavedSurvey(created);
    } finally {
      setSubmitting(false);
    }
  };

  if (savedSurvey) {
    return (
      <DashboardLayout title="Field Survey Saved">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#2D5A4A]/30 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#E8F0EC] text-[#2D5A4A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>
          <h2 className="text-3xl font-bold text-[#1F2A33]">
            {savedSurvey.status === "Pending Sync"
              ? "Saved Offline — Will Sync Automatically"
              : savedSurvey.status === "Draft"
              ? "Survey Draft Saved"
              : "Field Survey Submitted"}
          </h2>
          <p className="text-base text-[#52606D]">
            {savedSurvey.status === "Pending Sync"
              ? "Your phone is currently offline. This survey is safely stored on this device and will sync automatically as soon as connectivity returns."
              : savedSurvey.status === "Draft"
              ? "You can resume editing and submit this survey anytime from My Surveys."
              : "Submitted to the NGO coordinator queue for verification and resource allocation."}
          </p>

          <div className="bg-[#FBF7F0] border border-[#E5DEC9] rounded-xl p-5 text-left max-w-md mx-auto space-y-1.5 text-sm">
            <p>
              <strong>Survey ID:</strong>{" "}
              <span className="font-mono text-[#2D5A4A] font-bold">{savedSurvey._id}</span>
            </p>
            <p>
              <strong>Location:</strong> {savedSurvey.villageName}, {savedSurvey.taluk}
            </p>
            <p>
              <strong>Beneficiary:</strong> {savedSurvey.beneficiaryName} ({savedSurvey.beneficiaryType})
            </p>
            <p>
              <strong>People Affected:</strong> {savedSurvey.peopleAffected} ·{" "}
              <strong>Status:</strong> {savedSurvey.status}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/volunteer/surveys"
              className="px-6 py-3.5 rounded-xl bg-[#2D5A4A] text-white font-semibold text-base hover:bg-[#214438]"
            >
              View My Surveys
            </Link>
            <button
              type="button"
              onClick={() => {
                setSavedSurvey(null);
                setStep(1);
                setNotes("");
                setVoiceTranscript("");
                setHouseholds([]);
                setPhotos([]);
                setConsentGiven(false);
                navigate("/volunteer/new-survey");
              }}
              className="px-6 py-3.5 rounded-xl border border-[#D8D0BC] bg-white text-[#1F2A33] font-semibold text-base hover:bg-[#FBF7F0]"
            >
              Record Another Survey
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={existingSurvey ? `Edit Field Survey (${existingSurvey._id})` : "New Field Survey"}
      subtitle="Ask villagers or institution staff what they need, capture GPS, voice notes & photos, and save even without internet."
      action={
        <button
          type="button"
          onClick={() => setOfflineTestMode(!offlineTestMode)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border min-h-[44px] ${
            isOnline
              ? "bg-[#E8F0EC] border-[#2D5A4A]/30 text-[#214438]"
              : "bg-[#FDF3E4] border-[#D98324] text-[#7A440B]"
          }`}
        >
          {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          <span>{isOnline ? "Online (Tap to Test Offline)" : "Offline Mode Active (Tap for Online)"}</span>
        </button>
      }
    >
      {/* Mobile-First 5-Step Stepper */}
      <div className="max-w-4xl space-y-6">
        {restoredBanner && (
          <div className="p-4 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 text-sm text-[#214438] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Offline auto-save restored:</strong> Your in-progress field survey inputs were
              recovered from device storage.
            </span>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem(SURVEY_AUTOSAVE_KEY);
                } catch {
                  // Ignore
                }
                setRestoredBanner(false);
                setHouseholds([]);
                setNotes("");
                setVoiceTranscript("");
                setBeneficiaryName("");
                setConsentGiven(false);
                setStep(1);
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#2D5A4A]/30 text-xs font-bold hover:bg-[#FBF7F0]"
            >
              Reset Form
            </button>
          </div>
        )}

        {existingSurvey?.adminFeedback && (
          <div className="p-4 rounded-xl bg-[#FDF3E4] border border-[#D98324] text-sm text-[#7A440B]">
            <strong>Coordinator Feedback:</strong> {existingSurvey.adminFeedback}
          </div>
        )}

        <nav aria-label="Survey steps" className="bg-white rounded-2xl border border-[#E5DEC9] p-3">
          <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {STEPS.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <li key={s.num}>
                  <button
                    type="button"
                    onClick={() => setStep(s.num)}
                    className={`w-full py-2.5 px-2 rounded-xl text-center transition-colors min-h-[52px] flex flex-col items-center justify-center ${
                      active
                        ? "bg-[#2D5A4A] text-white font-bold"
                        : done
                        ? "bg-[#E8F0EC] text-[#214438] font-semibold"
                        : "bg-[#FBF7F0] text-[#52606D]"
                    }`}
                  >
                    <span className="text-xs font-mono">0{s.num}</span>
                    <span className="text-xs sm:text-sm truncate max-w-full">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 sm:p-8 space-y-6">
          {/* STEP 1: WHERE */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-[#1F2A33]">Step 1: Where are you visiting?</h2>
                  <p className="text-sm text-[#52606D]">
                    Select a village or care home, or capture your GPS coordinates automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewVillageBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#2D5A4A] text-[#2D5A4A] text-xs font-bold hover:bg-[#E8F0EC] min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Village</span>
                </button>
              </div>

              {showNewVillageBox && (
                <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#D8D0BC] space-y-3">
                  <p className="text-sm font-bold text-[#1F2A33]">Quick Add Village to Directory</p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={newVilName}
                      onChange={(e) => setNewVilName(e.target.value)}
                      placeholder="Village name *"
                      className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={newVilTaluk}
                      onChange={(e) => setNewVilTaluk(e.target.value)}
                      placeholder="Taluk"
                      className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm"
                    />
                    <input
                      type="number"
                      value={newVilHH}
                      onChange={(e) => setNewVilHH(e.target.value)}
                      placeholder="Households"
                      className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewVillageBox(false)}
                      className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveNewVillage()}
                      className="px-4 py-2 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold"
                    >
                      Save Village
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Linked Field Visit (Optional)
                  </label>
                  <select
                    value={visitId}
                    onChange={(e) => setVisitId(e.target.value)}
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[48px]"
                  >
                    <option value="">Unscheduled / Walk-in Visit</option>
                    {fieldVisits.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v._id}: {v.targetName} ({v.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Select Village from Directory
                  </label>
                  <select
                    value={villageId}
                    onChange={(e) => handleSelectVillage(e.target.value)}
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[48px]"
                  >
                    <option value="">Custom / Institution Location</option>
                    {villages.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name} — {v.taluk} ({v.households} households)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Village / Area Name *
                  </label>
                  <input
                    type="text"
                    value={villageName}
                    onChange={(e) => setVillageName(e.target.value)}
                    placeholder="e.g., Sulebhavi"
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">Taluk</label>
                  <input
                    type="text"
                    value={taluk}
                    onChange={(e) => setTaluk(e.target.value)}
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">District</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Local Contact Person (Gram Head / ASHA / Warden)
                  </label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Name of contact person"
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Contact Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] text-base"
                  />
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#1F2A33] mb-2">
                  GPS Location (Tap &ldquo;Use my current location&rdquo; or drag pin)
                </p>
                <LeafletMapPicker
                  latitude={latitude}
                  longitude={longitude}
                  address={`${villageName}, ${taluk}, ${district}`}
                  onChange={({ latitude: lat, longitude: lng }) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                />
              </div>
            </div>
          )}

          {/* STEP 2: WHO */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2A33]">Step 2: Who needs help?</h2>
                <p className="text-sm text-[#52606D]">
                  Choose the beneficiary category, pick an existing person/home or register an
                  assisted villager without needing an email or phone.
                </p>
              </div>

              <BeneficiaryTypeSelector
                value={beneficiaryType}
                onChange={(nextType) => {
                  setBeneficiaryType(nextType);
                  setSelectedBeneficiaryId("");
                }}
                compact
              />

              {/* Search existing OR Register New Assisted */}
              <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-bold text-[#1F2A33]">
                    Select Existing {beneficiaryType} or Register Assisted Beneficiary
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAssistedForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold min-h-[44px]"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {showAssistedForm ? "Close Assisted Form" : "Register New Assisted Beneficiary"}
                    </span>
                  </button>
                </div>

                {showAssistedForm ? (
                  <div className="p-4 rounded-xl bg-white border border-[#D8D0BC] space-y-4">
                    <p className="text-xs text-[#52606D]">
                      Assisted registration requires no email or password — saved directly with
                      your Volunteer ID.
                    </p>
                    <BeneficiarySpecificFields
                      type={beneficiaryType}
                      values={assistedDetails}
                      onChange={(patch) => setAssistedDetails((p) => ({ ...p, ...patch }))}
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleCreateAssisted()}
                        className="px-5 py-3 rounded-xl bg-[#2D5A4A] text-white text-sm font-bold min-h-[46px]"
                      >
                        Save Assisted Beneficiary
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={benSearch}
                        onChange={(e) => setBenSearch(e.target.value)}
                        placeholder={`Search ${beneficiaryType.toLowerCase()} by name, village, or phone...`}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto">
                      {filteredBeneficiaries.map((b) => {
                        const picked = selectedBeneficiaryId === b._id;
                        return (
                          <button
                            key={b._id}
                            type="button"
                            onClick={() => {
                              setSelectedBeneficiaryId(b._id);
                              setBeneficiaryName(b.beneficiaryName);
                              setPeopleAffected(b.numberOfPeople || 1);
                              if (b.contactPerson) setContactPerson(b.contactPerson);
                              if (b.contactNumber) setPhone(b.contactNumber);
                            }}
                            className={`text-left p-3 rounded-xl border-2 transition-colors ${
                              picked
                                ? "border-[#2D5A4A] bg-[#E8F0EC]"
                                : "border-[#D8D0BC] bg-white hover:border-[#2D5A4A]/60"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-bold text-[#1F2A33] truncate">
                                {b.beneficiaryName}
                              </p>
                              {b.isAssisted && (
                                <span className="text-[11px] font-semibold text-[#7A440B] bg-[#FDF3E4] px-2 py-0.5 rounded">
                                  Assisted
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#52606D] truncate mt-0.5">
                              {b.beneficiaryType} · {b.address}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-[#1F2A33]">
                    Survey Group / Beneficiary Label *
                  </label>
                  <input
                    type="text"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    placeholder={`e.g., ${villageName || "Sulebhavi"} Ward 2 Families`}
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                  />
                </div>
              </div>

              {/* Multi-Household Entry for Village Visits */}
              <div className="p-5 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#1F2A33]">
                      Add Multiple Households in One Village Visit (Optional)
                    </h3>
                    <p className="text-xs text-[#52606D]">
                      Walk house to house and tap &ldquo;Add Household&rdquo; for each family you speak with.
                    </p>
                  </div>
                  {households.length > 0 && (
                    <div className="px-3.5 py-2 rounded-xl bg-[#E8F0EC] text-[#214438] text-xs font-bold tabular-nums">
                      Village Summary: {villageHouseholdTotals.totalHH} households ·{" "}
                      {villageHouseholdTotals.totalPeople} people ·{" "}
                      {villageHouseholdTotals.totalItems} items
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                  <input
                    type="text"
                    value={hhHeadName}
                    onChange={(e) => setHhHeadName(e.target.value)}
                    placeholder="Head of family *"
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[44px]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={hhMembers}
                    onChange={(e) => setHhMembers(e.target.value)}
                    placeholder="Members"
                    title="Members"
                    className="px-3 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[44px]"
                  />
                  <select
                    value={hhItemType}
                    onChange={(e) => setHhItemType(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[44px]"
                  >
                    {RESOURCE_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {rt}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={hhItemQty}
                    onChange={(e) => setHhItemQty(e.target.value)}
                    placeholder="Qty"
                    className="px-3 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddHousehold}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-xs font-bold min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Household</span>
                  </button>
                </div>

                {households.length > 0 && (
                  <div className="divide-y divide-[#E5DEC9] rounded-xl border border-[#E5DEC9] bg-white overflow-hidden">
                    {households.map((hh) => (
                      <div
                        key={hh.id}
                        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-bold text-[#1F2A33]">{hh.headName}</span>
                          <span className="text-xs text-[#52606D] ml-2 tabular-nums">
                            ({hh.membersCount} members) ·{" "}
                            {hh.itemsNeeded.map((i) => `${i.quantity} ${i.itemName}`).join(", ")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setHouseholds((prev) => prev.filter((item) => item.id !== hh.id))
                          }
                          aria-label={`Remove ${hh.headName}`}
                          className="p-2 text-[#B5483A] hover:bg-[#FCECE9] rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: WHAT IS NEEDED */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2A33]">Step 3: What items are needed?</h2>
                <p className="text-sm text-[#52606D]">
                  Tap each essential item needed, enter quantities, or auto-calculate by headcount.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1F2A33]">
                      People Affected *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={peopleAffected}
                      onChange={(e) => setPeopleAffected(Math.max(1, Number(e.target.value) || 1))}
                      className="mt-1 w-28 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-base font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F2A33]">
                      Duration (Days) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationDays}
                      onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value) || 1))}
                      className="mt-1 w-28 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-base font-bold tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applyAutoSuggestAll}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8F0EC] text-[#214438] text-xs font-bold hover:bg-[#D7E6DF] min-h-[44px]"
                >
                  <Calculator className="w-4 h-4" />
                  <span>Auto-Suggest Quantities</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RESOURCE_TYPES.map((item) => {
                  const active = selectedItems[item] !== undefined;
                  const qty = selectedItems[item] ?? 0;
                  return (
                    <div
                      key={item}
                      className={`p-4 rounded-xl border-2 flex items-center justify-between gap-3 ${
                        active
                          ? "border-[#2D5A4A] bg-[#E8F0EC]/60"
                          : "border-[#D8D0BC] bg-[#FBF7F0]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item)}
                        className="flex items-center gap-3 text-left flex-1 min-h-[44px]"
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          readOnly
                          className="w-5 h-5 accent-[#2D5A4A]"
                        />
                        <span className="text-base font-bold text-[#1F2A33]">{item}</span>
                      </button>

                      {active && (
                        <input
                          type="number"
                          min={1}
                          value={qty}
                          onChange={(e) =>
                            setSelectedItems((prev) => ({
                              ...prev,
                              [item]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`${item} quantity`}
                          className="w-24 px-3 py-2 rounded-xl border border-[#D8D0BC] bg-white text-center text-base font-bold tabular-nums min-h-[44px]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-sm font-bold text-[#1F2A33] mb-2">Urgency Level</label>
                <div className="grid grid-cols-3 gap-3">
                  {(["Normal", "Urgent", "Critical"] as UrgencyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setUrgency(lvl)}
                      className={`py-3.5 px-4 rounded-xl border-2 text-sm font-bold min-h-[48px] inline-flex items-center justify-center gap-1.5 ${
                        urgency === lvl
                          ? lvl === "Normal"
                            ? "border-[#2D5A4A] bg-[#E8F0EC] text-[#214438]"
                            : "border-[#B5483A] bg-[#FCECE9] text-[#8E2F23]"
                          : "border-[#D8D0BC] bg-white text-[#1F2A33]"
                      }`}
                    >
                      {lvl !== "Normal" && <AlertTriangle className="w-4 h-4" />}
                      <span>{lvl}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SITUATION NOTES, VOICE, PHOTO, CONSENT */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2A33]">
                  Step 4: Situation Notes, Voice, Photo & Consent
                </h2>
                <p className="text-sm text-[#52606D]">
                  Tap situation flags, dictate notes in English, Kannada, or Hindi, attach photos,
                  and confirm villager consent.
                </p>
              </div>

              {/* Situation Flags */}
              <div>
                <label className="block text-sm font-bold text-[#1F2A33] mb-2">
                  Situation Flags (Tap all that apply)
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {SITUATION_FLAGS.map((flag) => {
                    const active = situationFlags.includes(flag);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() =>
                          setSituationFlags((prev) =>
                            prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
                          )
                        }
                        aria-pressed={active}
                        className={`px-4 py-2.5 rounded-xl border text-sm font-semibold min-h-[44px] ${
                          active
                            ? "bg-[#FCECE9] border-[#B5483A] text-[#8E2F23]"
                            : "bg-[#FBF7F0] border-[#D8D0BC] text-[#1F2A33]"
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Voice Input + Notes */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-[#1F2A33]">
                  Voice Recording / Villager Request Notes
                </label>
                <VoiceInputButton
                  language={voiceLang}
                  showLanguagePicker
                  onLanguageChange={setVoiceLang}
                  label="Record Villager Needs (Voice)"
                  onTranscript={(txt) =>
                    setVoiceTranscript((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))
                  }
                />
                <textarea
                  rows={2}
                  value={voiceTranscript}
                  onChange={(e) => setVoiceTranscript(e.target.value)}
                  placeholder="Voice transcript appears here (editable)..."
                  className="w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-sm"
                />
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional volunteer observations (access road, elderly/infant needs, local landmarks)..."
                  className="w-full px-4 py-3 rounded-xl border border-[#D8D0BC] bg-white text-base"
                />
              </div>

              {/* Photo Upload */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-[#1F2A33]">
                  Field Photos (Condition / Ration List / Shelter)
                </label>
                <label className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl border-2 border-dashed border-[#2D5A4A] bg-[#FBF7F0] text-[#2D5A4A] text-sm font-bold cursor-pointer hover:bg-[#E8F0EC] min-h-[48px]">
                  <Camera className="w-5 h-5" />
                  <span>Take / Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>

                {photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {photos.map((src, idx) => (
                      <div key={idx} className="relative rounded-xl overflow-hidden border border-[#E5DEC9] aspect-[4/3]">
                        <img
                          src={src}
                          alt={`Field condition ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center text-xs font-bold"
                          aria-label="Remove photo"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Consent */}
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#E8F0EC] border border-[#2D5A4A]/30 cursor-pointer min-h-[52px]">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="w-5 h-5 mt-0.5 accent-[#2D5A4A]"
                />
                <span className="text-sm font-bold text-[#214438]">
                  The person has agreed to share these details with SevaSetu coordinators and relief
                  volunteers. *
                </span>
              </label>
            </div>
          )}

          {/* STEP 5: REVIEW & SUBMIT */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2A33]">Step 5: Review & Submit</h2>
                <p className="text-sm text-[#52606D]">
                  {isOnline
                    ? "Device is online. Submitting now sends this survey straight to the NGO coordinator review queue."
                    : "Device is offline. Submitting now saves this survey safely on your device and auto-syncs when online."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-1">
                  <p className="text-xs font-bold text-[#52606D] uppercase">Location & Contact</p>
                  <p className="font-bold text-[#1F2A33]">
                    {villageName}, {taluk}, {district}
                  </p>
                  <p className="text-[#52606D]">
                    Contact: {contactPerson || "—"} ({phone || "No phone"})
                  </p>
                  <p className="text-xs font-mono text-[#2D5A4A] tabular-nums">
                    GPS: {latitude}° N, {longitude}° E
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-1">
                  <p className="text-xs font-bold text-[#52606D] uppercase">Beneficiary & Scale</p>
                  <p className="font-bold text-[#1F2A33]">
                    {beneficiaryName || `${villageName} Relief Group`}
                  </p>
                  <p className="text-[#52606D]">
                    Category: {beneficiaryType} · {peopleAffected} people · {durationDays} days
                  </p>
                  <p className="text-[#52606D]">
                    Urgency: <strong>{urgency}</strong> · Consent:{" "}
                    <strong>{consentGiven ? "Confirmed" : "Not checked"}</strong>
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#E5DEC9] space-y-2">
                <p className="text-xs font-bold text-[#52606D] uppercase">Items Requested</p>
                <div className="flex flex-wrap gap-2">
                  {itemsList.map((i) => (
                    <span
                      key={i.itemName}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#D8D0BC] text-sm font-semibold tabular-nums"
                    >
                      {i.itemName}: {i.quantity}
                    </span>
                  ))}
                </div>
                {households.length > 0 && (
                  <p className="text-xs font-semibold text-[#2D5A4A] pt-1">
                    Includes {households.length} individual household records ({villageHouseholdTotals.totalPeople} total members).
                  </p>
                )}
                {situationFlags.length > 0 && (
                  <p className="text-xs text-[#8E2F23] font-semibold">
                    Flags: {situationFlags.join(", ")}
                  </p>
                )}
                {(voiceTranscript || notes) && (
                  <p className="text-sm text-[#1F2A33] pt-1">
                    {notes} {voiceTranscript && `(Voice: "${voiceTranscript}")`}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="pt-5 border-t border-[#EFE9D8] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-[#D8D0BC] text-sm font-semibold text-[#1F2A33] hover:bg-[#FBF7F0] min-h-[48px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSaveOrSubmit("draft")}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-[#2D5A4A] text-sm font-semibold text-[#2D5A4A] hover:bg-[#E8F0EC] min-h-[48px]"
              >
                <Save className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>
            </div>

            <div>
              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(5, s + 1))}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2D5A4A] text-white text-base font-bold hover:bg-[#214438] min-h-[48px]"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveOrSubmit("submit")}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#2D5A4A] text-white text-base font-bold hover:bg-[#214438] min-h-[52px] disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? "Saving..."
                      : isOnline
                      ? "Submit Field Survey"
                      : "Save Offline (Auto-Sync)"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
