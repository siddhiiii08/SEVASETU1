import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
import type {
  AdminStatus,
  User,
  UserRole,
  Beneficiary,
  BeneficiaryType,
  HelpRequest,
  Donation,
  InventoryItem,
  Volunteer,
  Distribution,
  PortalNotification,
  PublicDonationSummary,
  PublicStats,
  ToastMessage,
  TransparencyFeedItem,
  DeliveryStatus,
  Campaign,
  CollectionCenter,
  StockMovement,
  InventoryCategory,
  Village,
  FieldVisit,
  FieldVisitStatus,
  FieldSurvey,
  UrgencyLevel,
} from "../types/models";
import {
  setAuthToken,
  setUnauthorizedHandler,
  fetchPublicBootstrap as apiFetchPublicBootstrap,
  fetchPortalBootstrap as apiFetchPortalBootstrap,
  setupInitialAdmin as apiSetupInitialAdmin,
  loginUser as apiLoginUser,
  demoLoginUser as apiDemoLoginUser,
  registerUser as apiRegisterUser,
  createAssistedBeneficiary as apiCreateAssistedBeneficiary,
  createRequest as apiCreateRequest,
  updateRequestStatus as apiUpdateRequestStatus,
  createPublicDonation as apiCreatePublicDonation,
  createDonation as apiCreateDonation,
  updateDonationStatus as apiUpdateDonationStatus,
  addDonationToInventoryApi,
  allocateResources as apiAllocateResources,
  updateDistributionStatus as apiUpdateDistributionStatus,
  assignDistributionVolunteerApi,
  createInventoryItemApi,
  updateInventoryItem as apiUpdateInventoryItem,
  deleteInventoryItem as apiDeleteInventoryItem,
  createCampaign as apiCreateCampaign,
  updateCampaign as apiUpdateCampaign,
  postCampaignUpdateApi,
  volunteerForCampaignApi,
  createCollectionCenter as apiCreateCollectionCenter,
  updateCollectionCenter as apiUpdateCollectionCenter,
  toggleUserActiveApi,
  updateUserProfile as apiUpdateUserProfile,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  createVillage as apiCreateVillage,
  createFieldVisit as apiCreateFieldVisit,
  updateFieldVisitStatus as apiUpdateFieldVisitStatus,
  createFieldSurvey as apiCreateFieldSurvey,
  deleteFieldSurveyApi,
  reviewFieldSurvey as apiReviewFieldSurvey,
} from "../services/api.js";
import { LanguageCode, t } from "../utils/i18n";

interface PortalBootstrapPayload {
  token?: string;
  user?: User;
  currentUser?: User;
  users?: User[];
  beneficiaries?: Beneficiary[];
  villages?: Village[];
  fieldVisits?: FieldVisit[];
  fieldSurveys?: FieldSurvey[];
  requests?: HelpRequest[];
  donations?: Donation[];
  inventory?: InventoryItem[];
  volunteers?: Volunteer[];
  distributions?: Distribution[];
  notifications?: PortalNotification[];
  campaigns?: Campaign[];
  collectionCenters?: CollectionCenter[];
  stockMovements?: StockMovement[];
  publicStats?: PublicStats;
  publicDonations?: PublicDonationSummary[];
  transparencyFeed?: TransparencyFeedItem[];
  adminStatus?: AdminStatus;
}

interface PortalContextValue {
  currentUser: User | null;
  currentBeneficiary: Beneficiary | null;
  currentVolunteer: Volunteer | null;
  adminStatus: AdminStatus;
  publicStats: PublicStats;
  publicDonations: PublicDonationSummary[];
  transparencyFeed: TransparencyFeedItem[];
  users: User[];
  beneficiaries: Beneficiary[];
  villages: Village[];
  fieldVisits: FieldVisit[];
  fieldSurveys: FieldSurvey[];
  requests: HelpRequest[];
  donations: Donation[];
  inventory: InventoryItem[];
  volunteers: Volunteer[];
  distributions: Distribution[];
  notifications: PortalNotification[];
  campaigns: Campaign[];
  collectionCenters: CollectionCenter[];
  stockMovements: StockMovement[];
  userNotifications: PortalNotification[];
  unreadCount: number;
  emergencyCampaign: Campaign | null;
  toasts: ToastMessage[];
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  tr: (key: string) => string;
  isOnline: boolean;
  offlineTestMode: boolean;
  setOfflineTestMode: (offline: boolean) => void;
  pendingSyncCount: number;
  showToast: (type: ToastMessage["type"], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
  refreshPortal: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (role: Exclude<UserRole, "Administrator">) => Promise<User>;
  setupAdmin: (payload: { password: string; name?: string; phone?: string }) => Promise<User>;
  register: (payload: Record<string, string | number>) => Promise<User>;
  registerAssistedBeneficiary: (
    payload: Partial<Beneficiary> & {
      beneficiaryName: string;
      beneficiaryType: BeneficiaryType;
      address: string;
    }
  ) => Promise<Beneficiary>;
  logout: () => void;
  submitRequest: (payload: {
    resourceType: string;
    quantity: number;
    description: string;
    location: string;
    latitude: number;
    longitude: number;
    urgency: UrgencyLevel;
    campaignId?: string | null;
    voiceInputUsed: boolean;
    peopleToServe?: number;
    durationDays?: number;
    beneficiaryTypeOverride?: BeneficiaryType;
    beneficiaryDetails?: Partial<Beneficiary>;
  }) => Promise<HelpRequest>;
  approveRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string, reason: string) => Promise<void>;
  submitDonation: (payload: {
    resourceType: string;
    quantity: number;
    donationDate: string;
    note: string;
    pickupAddress: string;
    campaignId?: string | null;
    dropoffType?: "Pickup" | "Drop-off";
    collectionCenterId?: string | null;
    anonymous?: boolean;
    donorName?: string;
    donorPhone?: string;
    donorEmail?: string;
    monetaryAmount?: number;
  }) => Promise<Donation>;
  setDonationStatus: (donationId: string, status: "Accepted" | "Rejected" | "Collected") => Promise<void>;
  addDonationToInventory: (donationId: string) => Promise<void>;
  allocateToRequest: (payload: {
    requestId: string;
    inventoryItemId: string;
    quantity: number;
    volunteerId: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    suggestedCenter?: { center: CollectionCenter; distanceKm: number; available: number };
  }>;
  advanceDistributionStatus: (
    distributionId: string,
    status: DeliveryStatus,
    proof?: { deliveryPhoto?: string | null; beneficiaryConfirmed?: boolean; confirmationCode?: string }
  ) => Promise<void>;
  addStockToInventory: (
    itemId: string,
    addQty: number,
    reason?: string,
    updatedFields?: Partial<InventoryItem>
  ) => Promise<void>;
  adjustInventoryStock: (
    itemId: string,
    deltaQty: number,
    reason: string
  ) => Promise<void>;
  createInventoryItem: (payload: {
    itemName: string;
    category: InventoryCategory;
    unit: string;
    availableQuantity: number;
    reorderLevel: number;
    expiryDate: string | null;
    collectionCenterId: string;
    campaignId?: string | null;
  }) => Promise<void>;
  removeInventoryItem: (itemId: string) => Promise<void>;
  addCampaign: (
    payload: Omit<Campaign, "_id" | "volunteersAssigned" | "updates" | "createdBy">
  ) => Promise<Campaign>;
  editCampaign: (campaignId: string, updates: Partial<Campaign>) => Promise<void>;
  postCampaignUpdate: (campaignId: string, title: string, message: string) => Promise<void>;
  volunteerForCampaign: (campaignId: string, volunteerId?: string) => Promise<void>;
  addCollectionCenter: (payload: Omit<CollectionCenter, "_id">) => Promise<CollectionCenter>;
  editCollectionCenter: (centerId: string, updates: Partial<CollectionCenter>) => Promise<void>;
  assignVolunteerToDistribution: (distributionId: string, volunteerId: string) => Promise<void>;
  unassignDistributionTask: (distributionId: string) => Promise<void>;
  toggleUserActive: (userId: string) => Promise<void>;
  updateProfile: (updates: {
    name: string;
    phone: string;
    address: string;
    location: string;
    latitude?: number;
    longitude?: number;
    beneficiaryName?: string;
    beneficiaryType?: Beneficiary["beneficiaryType"];
    skills?: string;
    availability?: Volunteer["availability"];
  }) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  createVillage: (
    payload: Omit<Village, "_id" | "lastVisitDate" | "lastDeliveryDate">
  ) => Promise<Village>;
  assignFieldVisit: (payload: {
    villageId?: string | null;
    beneficiaryId?: string | null;
    targetType: "Village" | "Institution";
    targetName: string;
    taluk?: string;
    district?: string;
    latitude: number;
    longitude: number;
    volunteerId: string;
    plannedDate: string;
    route: string;
    notes?: string;
  }) => Promise<FieldVisit>;
  advanceFieldVisitStatus: (visitId: string, status: FieldVisitStatus) => Promise<void>;
  submitFieldSurvey: (
    payload: Omit<FieldSurvey, "_id" | "createdAt" | "syncedAt" | "status"> & { _id?: string },
    mode: "draft" | "submit"
  ) => Promise<FieldSurvey>;
  deleteFieldSurvey: (surveyId: string) => Promise<void>;
  syncPendingSurveys: () => Promise<number>;
  reviewFieldSurvey: (
    surveyId: string,
    decision: "approve" | "reject" | "request_info",
    note?: string
  ) => Promise<void>;
}

const DEFAULT_PUBLIC_STATS: PublicStats = {
  totalRequests: 0,
  requestsDelivered: 0,
  totalDonations: 0,
  activeCampaignsCount: 0,
  totalVolunteers: 0,
  totalStockUnits: 0,
};

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [fieldVisits, setFieldVisits] = useState<FieldVisit[]>([]);
  const [fieldSurveys, setFieldSurveys] = useState<FieldSurvey[]>([]);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [collectionCenters, setCollectionCenters] = useState<CollectionCenter[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);

  const [publicStats, setPublicStats] = useState<PublicStats>(DEFAULT_PUBLIC_STATS);
  const [publicDonations, setPublicDonations] = useState<PublicDonationSummary[]>([]);
  const [transparencyFeed, setTransparencyFeed] = useState<TransparencyFeedItem[]>([]);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    setupRequired: false,
    envConfigured: false,
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [offlineTestMode, setOfflineTestMode] = useState<boolean>(false);

  const isOnline = browserOnline && !offlineTestMode;

  const tr = useCallback((key: string) => t(language, key), [language]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastMessage["type"], title: string, message?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4800);
    },
    [dismissToast]
  );

  const applyPublicPayload = useCallback((data: PortalBootstrapPayload) => {
    if (data.campaigns) setCampaigns(data.campaigns);
    if (data.collectionCenters) setCollectionCenters(data.collectionCenters);
    if (data.publicStats) setPublicStats(data.publicStats);
    if (data.publicDonations) setPublicDonations(data.publicDonations);
    if (data.transparencyFeed) setTransparencyFeed(data.transparencyFeed);
    if (data.adminStatus) setAdminStatus(data.adminStatus);
  }, []);

  const applyScopedPayload = useCallback(
    (data: PortalBootstrapPayload) => {
      applyPublicPayload(data);
      if (data.token) {
        setAuthToken(data.token);
      }
      const nextUser = data.currentUser || data.user || null;
      if (nextUser) setCurrentUser(nextUser);
      setUsers(data.users ?? []);
      setBeneficiaries(data.beneficiaries ?? []);
      setVillages(data.villages ?? []);
      setFieldVisits(data.fieldVisits ?? []);
      setFieldSurveys(data.fieldSurveys ?? []);
      setRequests(data.requests ?? []);
      setDonations(data.donations ?? []);
      setInventory(data.inventory ?? []);
      setVolunteers(data.volunteers ?? []);
      setDistributions(data.distributions ?? []);
      setNotifications(data.notifications ?? []);
      setStockMovements(data.stockMovements ?? []);
    },
    [applyPublicPayload]
  );

  const clearPrivateState = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setUsers([]);
    setBeneficiaries([]);
    setVillages([]);
    setFieldVisits([]);
    setFieldSurveys([]);
    setRequests([]);
    setDonations([]);
    setInventory([]);
    setVolunteers([]);
    setDistributions([]);
    setNotifications([]);
    setStockMovements([]);
  }, []);

  const refreshPublic = useCallback(async () => {
    try {
      const pub = (await apiFetchPublicBootstrap()) as PortalBootstrapPayload;
      applyPublicPayload(pub);
    } catch {
      // Keep current state on transient network glitch
    }
  }, [applyPublicPayload]);

  const refreshPortal = useCallback(async () => {
    if (!currentUser) {
      await refreshPublic();
      return;
    }
    const scoped = (await apiFetchPortalBootstrap()) as PortalBootstrapPayload;
    applyScopedPayload(scoped);
  }, [currentUser, refreshPublic, applyScopedPayload]);

  useEffect(() => {
    void refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearPrivateState();
      void refreshPublic();
      showToast("error", "Session ended", "Please sign in again to continue.");
    });
  }, [clearPrivateState, refreshPublic, showToast]);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => {
      setBrowserOnline(false);
      showToast("info", "Connection offline", "Check your network connection.");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [showToast]);

  const syncPendingSurveys = useCallback(async () => {
    const pending = fieldSurveys.filter((s) => s.status === "Pending Sync");
    if (pending.length === 0) return 0;
    let synced = 0;
    for (const s of pending) {
      const res = (await apiCreateFieldSurvey({ ...s, status: "Submitted" })) as {
        survey: FieldSurvey;
      };
      setFieldSurveys((prev) => prev.map((item) => (item._id === s._id ? res.survey : item)));
      synced += 1;
    }
    showToast("success", `Synced ${synced} field survey(s)`);
    return synced;
  }, [fieldSurveys, showToast]);

  const prevIsOnlineRef = useRef<boolean>(isOnline);
  useEffect(() => {
    const wasOnline = prevIsOnlineRef.current;
    prevIsOnlineRef.current = isOnline;
    if (!wasOnline && isOnline && fieldSurveys.some((s) => s.status === "Pending Sync")) {
      void syncPendingSurveys();
    }
  }, [isOnline, fieldSurveys, syncPendingSurveys]);

  const pendingSyncCount = useMemo(
    () => fieldSurveys.filter((s) => s.status === "Pending Sync").length,
    [fieldSurveys]
  );

  const emergencyCampaign = useMemo(
    () => campaigns.find((c) => c.status === "Active" && c.emergencyMode) || null,
    [campaigns]
  );

  const currentBeneficiary = useMemo(() => {
    if (!currentUser || currentUser.role !== "Beneficiary") return null;
    return beneficiaries.find((b) => b.userId === currentUser._id) || null;
  }, [currentUser, beneficiaries]);

  const currentVolunteer = useMemo(() => {
    if (!currentUser || currentUser.role !== "Volunteer") return null;
    return volunteers.find((v) => v.userId === currentUser._id) || null;
  }, [currentUser, volunteers]);

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => n.userId === currentUser._id);
  }, [currentUser, notifications]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const payload = (await apiLoginUser({ email, password })) as PortalBootstrapPayload;
      applyScopedPayload(payload);
      const user = payload.user!;
      showToast("success", `Signed in as ${user.name}`, `Role: ${user.role}`);
      return user;
    },
    [applyScopedPayload, showToast]
  );

  const demoLogin = useCallback(
    async (role: Exclude<UserRole, "Administrator">) => {
      const payload = (await apiDemoLoginUser(role)) as PortalBootstrapPayload;
      applyScopedPayload(payload);
      const user = payload.user!;
      showToast("success", `Welcome, ${user.name}`, `Demo session active (${role})`);
      return user;
    },
    [applyScopedPayload, showToast]
  );

  const setupAdmin = useCallback(
    async (setupPayload: { password: string; name?: string; phone?: string }) => {
      const payload = (await apiSetupInitialAdmin(setupPayload)) as PortalBootstrapPayload;
      applyScopedPayload(payload);
      const user = payload.user!;
      showToast("success", "Administrator access configured", `Signed in as ${user.name}`);
      return user;
    },
    [applyScopedPayload, showToast]
  );

  const register = useCallback(
    async (formPayload: Record<string, string | number>) => {
      const payload = (await apiRegisterUser(formPayload)) as PortalBootstrapPayload;
      applyScopedPayload(payload);
      const user = payload.user!;
      showToast("success", "Account created successfully", `Signed in as ${user.role}`);
      return user;
    },
    [applyScopedPayload, showToast]
  );

  const registerAssistedBeneficiary = useCallback(
    async (
      payload: Partial<Beneficiary> & {
        beneficiaryName: string;
        beneficiaryType: BeneficiaryType;
        address: string;
      }
    ) => {
      const res = (await apiCreateAssistedBeneficiary(payload)) as {
        beneficiary: Beneficiary;
      };
      setBeneficiaries((prev) => [res.beneficiary, ...prev]);
      showToast(
        "success",
        `Registered assisted beneficiary: ${res.beneficiary.beneficiaryName}`,
        "Saved to portal database."
      );
      return res.beneficiary;
    },
    [showToast]
  );

  const logout = useCallback(() => {
    clearPrivateState();
    void refreshPublic();
    showToast("info", "You have been signed out");
  }, [clearPrivateState, refreshPublic, showToast]);

  const submitRequest = useCallback(
    async (payload: {
      resourceType: string;
      quantity: number;
      description: string;
      location: string;
      latitude: number;
      longitude: number;
      urgency: UrgencyLevel;
      campaignId?: string | null;
      voiceInputUsed: boolean;
      peopleToServe?: number;
      durationDays?: number;
      beneficiaryTypeOverride?: BeneficiaryType;
      beneficiaryDetails?: Partial<Beneficiary>;
    }) => {
      const res = (await apiCreateRequest(payload)) as {
        request: HelpRequest;
        beneficiary: Beneficiary;
        publicStats?: PublicStats;
        transparencyFeed?: TransparencyFeedItem[];
      };

      setRequests((prev) => [res.request, ...prev]);
      if (res.beneficiary) {
        setBeneficiaries((prev) =>
          prev.map((b) => (b._id === res.beneficiary._id ? res.beneficiary : b))
        );
      }
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.transparencyFeed) setTransparencyFeed(res.transparencyFeed);

      showToast(
        "success",
        `Request ${res.request._id} submitted`,
        res.request.campaignId
          ? "Marked as Priority Disaster Relief for faster verification."
          : "An NGO coordinator will verify it shortly."
      );
      return res.request;
    },
    [showToast]
  );

  const approveRequest = useCallback(
    async (requestId: string) => {
      const res = (await apiUpdateRequestStatus(requestId, "Approved")) as {
        request: HelpRequest;
        publicStats?: PublicStats;
        transparencyFeed?: TransparencyFeedItem[];
      };
      setRequests((prev) =>
        prev.map((req) => (req._id === requestId ? res.request : req))
      );
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.transparencyFeed) setTransparencyFeed(res.transparencyFeed);
      showToast("success", `Request ${requestId} approved`);
    },
    [showToast]
  );

  const rejectRequest = useCallback(
    async (requestId: string, reason: string) => {
      const res = (await apiUpdateRequestStatus(requestId, "Rejected", reason)) as {
        request: HelpRequest;
        publicStats?: PublicStats;
        transparencyFeed?: TransparencyFeedItem[];
      };
      setRequests((prev) =>
        prev.map((req) => (req._id === requestId ? res.request : req))
      );
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.transparencyFeed) setTransparencyFeed(res.transparencyFeed);
      showToast("info", `Request ${requestId} marked as rejected`);
    },
    [showToast]
  );

  const submitDonation = useCallback(
    async (payload: {
      resourceType: string;
      quantity: number;
      donationDate: string;
      note: string;
      pickupAddress: string;
      campaignId?: string | null;
      dropoffType?: "Pickup" | "Drop-off";
      collectionCenterId?: string | null;
      anonymous?: boolean;
      donorName?: string;
      donorPhone?: string;
      donorEmail?: string;
      monetaryAmount?: number;
    }) => {
      const canUseProtectedRoute =
        currentUser && (currentUser.role === "Donor" || currentUser.role === "Administrator");
      const res = (canUseProtectedRoute
        ? await apiCreateDonation(payload)
        : await apiCreatePublicDonation(payload)) as {
        donation: Donation;
        campaign?: Campaign;
        publicStats?: PublicStats;
        publicDonations?: PublicDonationSummary[];
      };

      if (canUseProtectedRoute) {
        setDonations((prev) => [res.donation, ...prev]);
      }
      if (res.campaign) {
        setCampaigns((prev) =>
          prev.map((c) => (c._id === res.campaign!._id ? res.campaign! : c))
        );
      }
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.publicDonations) setPublicDonations(res.publicDonations);

      showToast(
        "success",
        `Donation ${res.donation._id} received`,
        "Thank you for supporting the relief effort."
      );
      return res.donation;
    },
    [currentUser, showToast]
  );

  const setDonationStatus = useCallback(
    async (donationId: string, status: "Accepted" | "Rejected" | "Collected") => {
      const res = (await apiUpdateDonationStatus(donationId, status)) as {
        donation: Donation;
        publicStats?: PublicStats;
        publicDonations?: PublicDonationSummary[];
      };
      setDonations((prev) =>
        prev.map((d) => (d._id === donationId ? res.donation : d))
      );
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.publicDonations) setPublicDonations(res.publicDonations);
      showToast("success", `Donation ${donationId} updated to ${status}`);
    },
    [showToast]
  );

  const addDonationToInventory = useCallback(
    async (donationId: string) => {
      const res = (await addDonationToInventoryApi(donationId)) as {
        donation: Donation;
        inventoryItem: InventoryItem;
        movement: StockMovement;
        createdNewItem: boolean;
        publicStats?: PublicStats;
      };
      setDonations((prev) =>
        prev.map((d) => (d._id === donationId ? res.donation : d))
      );
      setInventory((prev) =>
        res.createdNewItem
          ? [...prev, res.inventoryItem]
          : prev.map((i) => (i._id === res.inventoryItem._id ? res.inventoryItem : i))
      );
      if (res.movement) {
        setStockMovements((prev) => [res.movement, ...prev]);
      }
      if (res.publicStats) setPublicStats(res.publicStats);

      showToast(
        "success",
        "Inventory updated",
        `Added ${res.donation.quantity} ${res.donation.resourceType} to depot stock.`
      );
    },
    [showToast]
  );

  const allocateToRequest = useCallback(
    async ({
      requestId,
      inventoryItemId,
      quantity,
      volunteerId,
    }: {
      requestId: string;
      inventoryItemId: string;
      quantity: number;
      volunteerId: string;
    }) => {
      try {
        const res = (await apiAllocateResources({
          requestId,
          inventoryItemId,
          quantity,
          volunteerId,
        })) as {
          distribution: Distribution;
          inventoryItem: InventoryItem;
          movement: StockMovement;
          request: HelpRequest;
          volunteer: Volunteer;
        };

        setInventory((prev) =>
          prev.map((i) => (i._id === res.inventoryItem._id ? res.inventoryItem : i))
        );
        setStockMovements((prev) => [res.movement, ...prev]);
        setDistributions((prev) => [res.distribution, ...prev]);
        setVolunteers((prev) =>
          prev.map((v) => (v._id === res.volunteer._id ? res.volunteer : v))
        );
        setRequests((prev) =>
          prev.map((r) => (r._id === res.request._id ? res.request : r))
        );

        showToast(
          "success",
          "Resources allocated",
          `Task ${res.distribution._id} assigned to volunteer.`
        );
        return { ok: true };
      } catch (err) {
        const errorObj = err as Error & {
          suggestedCenter?: { center: CollectionCenter; distanceKm: number; available: number };
        };
        showToast("error", "Allocation failed", errorObj.message);
        return {
          ok: false,
          error: errorObj.message,
          suggestedCenter: errorObj.suggestedCenter,
        };
      }
    },
    [showToast]
  );

  const advanceDistributionStatus = useCallback(
    async (
      distributionId: string,
      status: DeliveryStatus,
      proof?: { deliveryPhoto?: string | null; beneficiaryConfirmed?: boolean; confirmationCode?: string }
    ) => {
      const res = (await apiUpdateDistributionStatus(distributionId, status, proof)) as {
        distribution: Distribution;
        request: HelpRequest;
        village?: Village | null;
        survey?: FieldSurvey | null;
        publicStats?: PublicStats;
        transparencyFeed?: TransparencyFeedItem[];
      };

      setDistributions((prev) =>
        prev.map((d) => (d._id === distributionId ? res.distribution : d))
      );
      if (res.request) {
        setRequests((prev) =>
          prev.map((r) => (r._id === res.request._id ? res.request : r))
        );
      }
      if (res.village) {
        setVillages((prev) =>
          prev.map((v) => (v._id === res.village!._id ? res.village! : v))
        );
      }
      if (res.survey) {
        setFieldSurveys((prev) =>
          prev.map((s) => (s._id === res.survey!._id ? res.survey! : s))
        );
      }
      if (status === "Delivered") {
        setInventory((prev) =>
          prev.map((item) =>
            item.resourceType === res.distribution.resourceType &&
            (!res.distribution.collectionCenterId ||
              item.collectionCenterId === res.distribution.collectionCenterId)
              ? {
                  ...item,
                  allocatedQuantity: Math.max(
                    0,
                    item.allocatedQuantity - res.distribution.quantity
                  ),
                }
              : item
          )
        );
      }
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.transparencyFeed) setTransparencyFeed(res.transparencyFeed);

      showToast("success", `Task ${distributionId} marked as ${status}`);
    },
    [showToast]
  );

  const addStockToInventory = useCallback(
    async (
      itemId: string,
      addQty: number,
      reason = "Direct restock",
      updatedFields?: Partial<InventoryItem>
    ) => {
      const res = (await apiUpdateInventoryItem(itemId, {
        addQty,
        reason,
        ...updatedFields,
      })) as { item: InventoryItem; movement: StockMovement | null };

      setInventory((prev) => prev.map((i) => (i._id === itemId ? res.item : i)));
      if (res.movement) {
        setStockMovements((prev) => [res.movement!, ...prev]);
      }
      showToast("success", "Inventory updated successfully");
    },
    [showToast]
  );

  const adjustInventoryStock = useCallback(
    async (itemId: string, deltaQty: number, reason: string) => {
      const res = (await apiUpdateInventoryItem(itemId, { deltaQty, reason })) as {
        item: InventoryItem;
        movement: StockMovement | null;
      };
      setInventory((prev) => prev.map((i) => (i._id === itemId ? res.item : i)));
      if (res.movement) {
        setStockMovements((prev) => [res.movement!, ...prev]);
      }
      showToast(
        "success",
        "Stock adjusted",
        `${res.item.itemName}: ${deltaQty > 0 ? `+${deltaQty}` : deltaQty}`
      );
    },
    [showToast]
  );

  const createInventoryItem = useCallback(
    async (payload: {
      itemName: string;
      category: InventoryCategory;
      unit: string;
      availableQuantity: number;
      reorderLevel: number;
      expiryDate: string | null;
      collectionCenterId: string;
      campaignId?: string | null;
    }) => {
      const res = (await createInventoryItemApi(payload)) as {
        item: InventoryItem;
        movement: StockMovement | null;
      };
      setInventory((prev) => [...prev, res.item]);
      if (res.movement) {
        setStockMovements((prev) => [res.movement!, ...prev]);
      }
      showToast("success", `Added ${res.item.itemName} to inventory`);
    },
    [showToast]
  );

  const removeInventoryItem = useCallback(
    async (itemId: string) => {
      await apiDeleteInventoryItem(itemId);
      setInventory((prev) => prev.filter((i) => i._id !== itemId));
      showToast("info", "Inventory item removed");
    },
    [showToast]
  );

  const addCampaign = useCallback(
    async (
      payload: Omit<Campaign, "_id" | "volunteersAssigned" | "updates" | "createdBy">
    ) => {
      const res = (await apiCreateCampaign(payload)) as { campaign: Campaign };
      setCampaigns((prev) => [res.campaign, ...prev]);
      showToast("success", `Campaign "${res.campaign.title}" launched`);
      return res.campaign;
    },
    [showToast]
  );

  const editCampaign = useCallback(
    async (campaignId: string, updates: Partial<Campaign>) => {
      const res = (await apiUpdateCampaign(campaignId, updates)) as { campaign: Campaign };
      setCampaigns((prev) =>
        prev.map((c) => (c._id === campaignId ? res.campaign : c))
      );
      showToast("success", "Campaign updated");
    },
    [showToast]
  );

  const postCampaignUpdate = useCallback(
    async (campaignId: string, title: string, message: string) => {
      const res = (await postCampaignUpdateApi(campaignId, title, message)) as {
        campaign: Campaign;
      };
      setCampaigns((prev) =>
        prev.map((c) => (c._id === campaignId ? res.campaign : c))
      );
      showToast("success", "Campaign update published");
    },
    [showToast]
  );

  const volunteerForCampaign = useCallback(
    async (campaignId: string, volunteerId?: string) => {
      const res = (await volunteerForCampaignApi(
        campaignId,
        volunteerId || currentVolunteer?._id
      )) as { campaign: Campaign };
      setCampaigns((prev) =>
        prev.map((c) => (c._id === campaignId ? res.campaign : c))
      );
      showToast(
        "success",
        "Registered as campaign volunteer",
        "Our coordinator will reach out with shift details."
      );
    },
    [currentVolunteer, showToast]
  );

  const addCollectionCenter = useCallback(
    async (payload: Omit<CollectionCenter, "_id">) => {
      const res = (await apiCreateCollectionCenter(payload)) as { center: CollectionCenter };
      setCollectionCenters((prev) => [...prev, res.center]);
      showToast("success", `Added collection center: ${res.center.name}`);
      return res.center;
    },
    [showToast]
  );

  const editCollectionCenter = useCallback(
    async (centerId: string, updates: Partial<CollectionCenter>) => {
      const res = (await apiUpdateCollectionCenter(centerId, updates)) as {
        center: CollectionCenter;
      };
      setCollectionCenters((prev) =>
        prev.map((c) => (c._id === centerId ? res.center : c))
      );
      showToast("success", "Collection center updated");
    },
    [showToast]
  );

  const assignVolunteerToDistribution = useCallback(
    async (distributionId: string, volunteerId: string) => {
      const res = (await assignDistributionVolunteerApi(distributionId, volunteerId)) as {
        distribution: Distribution;
        volunteers: Volunteer[];
      };
      setDistributions((prev) =>
        prev.map((d) => (d._id === distributionId ? res.distribution : d))
      );
      setVolunteers(res.volunteers);
      showToast("success", `Assigned ${distributionId} to volunteer`);
    },
    [showToast]
  );

  const unassignDistributionTask = useCallback(
    async (distributionId: string) => {
      const res = (await assignDistributionVolunteerApi(distributionId, "")) as {
        distribution: Distribution;
        volunteers: Volunteer[];
      };
      setDistributions((prev) =>
        prev.map((d) => (d._id === distributionId ? res.distribution : d))
      );
      setVolunteers(res.volunteers);
      showToast("info", `Unassigned task ${distributionId}`);
    },
    [showToast]
  );

  const toggleUserActive = useCallback(
    async (userId: string) => {
      const res = (await toggleUserActiveApi(userId)) as { user: User };
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.user : u)));
      showToast(
        "info",
        res.user.active ? "User account activated" : "User account deactivated"
      );
    },
    [showToast]
  );

  const updateProfile = useCallback(
    async (updates: {
      name: string;
      phone: string;
      address: string;
      location: string;
      latitude?: number;
      longitude?: number;
      beneficiaryName?: string;
      beneficiaryType?: Beneficiary["beneficiaryType"];
      skills?: string;
      availability?: Volunteer["availability"];
    }) => {
      if (!currentUser) return;
      const res = (await apiUpdateUserProfile(updates)) as {
        user: User;
        beneficiary: Beneficiary | null;
        volunteer: Volunteer | null;
      };

      setCurrentUser(res.user);
      setUsers((prev) => prev.map((u) => (u._id === res.user._id ? res.user : u)));

      if (res.beneficiary) {
        setBeneficiaries((prev) =>
          prev.map((b) => (b._id === res.beneficiary!._id ? res.beneficiary! : b))
        );
      }
      if (res.volunteer) {
        setVolunteers((prev) =>
          prev.map((v) => (v._id === res.volunteer!._id ? res.volunteer! : v))
        );
      }

      showToast("success", "Profile saved successfully");
    },
    [currentUser, showToast]
  );

  const markNotificationRead = useCallback(async (notifId: string) => {
    await markNotificationReadApi(notifId);
    setNotifications((prev) =>
      prev.map((n) => (n._id === notifId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!currentUser) return;
    await markAllNotificationsReadApi();
    setNotifications((prev) =>
      prev.map((n) => (n.userId === currentUser._id ? { ...n, read: true } : n))
    );
    showToast("info", "All notifications marked as read");
  }, [currentUser, showToast]);

  const createVillage = useCallback(
    async (payload: Omit<Village, "_id" | "lastVisitDate" | "lastDeliveryDate">) => {
      const res = (await apiCreateVillage(payload)) as { village: Village };
      setVillages((prev) => [res.village, ...prev]);
      showToast("success", `Village "${res.village.name}" added to directory`);
      return res.village;
    },
    [showToast]
  );

  const assignFieldVisit = useCallback(
    async (payload: {
      villageId?: string | null;
      beneficiaryId?: string | null;
      targetType: "Village" | "Institution";
      targetName: string;
      taluk?: string;
      district?: string;
      latitude: number;
      longitude: number;
      volunteerId: string;
      plannedDate: string;
      route: string;
      notes?: string;
    }) => {
      const res = (await apiCreateFieldVisit(payload)) as { visit: FieldVisit };
      setFieldVisits((prev) => [res.visit, ...prev]);
      showToast("success", `Field visit assigned to ${res.visit.targetName}`);
      return res.visit;
    },
    [showToast]
  );

  const advanceFieldVisitStatus = useCallback(
    async (visitId: string, status: FieldVisitStatus) => {
      const res = (await apiUpdateFieldVisitStatus(visitId, status)) as {
        visitId: string;
        status: FieldVisitStatus;
        completedDate: string | null;
      };
      const targetVisit = fieldVisits.find((v) => v._id === visitId);
      setFieldVisits((prev) =>
        prev.map((v) =>
          v._id === visitId
            ? { ...v, status: res.status, completedDate: res.completedDate }
            : v
        )
      );
      if (status === "Completed" && targetVisit?.villageId) {
        const todayStr = new Date().toISOString().split("T")[0];
        setVillages((prev) =>
          prev.map((vil) =>
            vil._id === targetVisit.villageId ? { ...vil, lastVisitDate: todayStr } : vil
          )
        );
      }
      showToast("success", `Visit ${visitId} marked as ${status}`);
    },
    [fieldVisits, showToast]
  );

  const submitFieldSurvey = useCallback(
    async (
      payload: Omit<FieldSurvey, "_id" | "createdAt" | "syncedAt" | "status"> & { _id?: string },
      mode: "draft" | "submit"
    ) => {
      const status = mode === "draft" ? "Draft" : "Submitted";
      const res = (await apiCreateFieldSurvey({
        ...payload,
        collectedOffline: false,
        status,
      })) as { survey: FieldSurvey };

      setFieldSurveys((prev) => {
        const exists = prev.some((s) => s._id === res.survey._id);
        return exists
          ? prev.map((s) => (s._id === res.survey._id ? res.survey : s))
          : [res.survey, ...prev];
      });

      if (status === "Submitted" && payload.villageId) {
        const todayStr = new Date().toISOString().split("T")[0];
        setVillages((prev) =>
          prev.map((vil) =>
            vil._id === payload.villageId ? { ...vil, lastVisitDate: todayStr } : vil
          )
        );
      }

      if (status === "Submitted") {
        showToast(
          "success",
          `Field survey ${res.survey._id} submitted`,
          "Sent to NGO Coordinator for verification."
        );
      } else {
        showToast("info", `Draft ${res.survey._id} saved`);
      }

      return res.survey;
    },
    [showToast]
  );

  const deleteFieldSurvey = useCallback(
    async (surveyId: string) => {
      await deleteFieldSurveyApi(surveyId);
      setFieldSurveys((prev) => prev.filter((s) => s._id !== surveyId));
      showToast("info", `Survey draft ${surveyId} removed`);
    },
    [showToast]
  );

  const reviewFieldSurvey = useCallback(
    async (
      surveyId: string,
      decision: "approve" | "reject" | "request_info",
      note = ""
    ) => {
      const res = (await apiReviewFieldSurvey(surveyId, decision, note)) as {
        survey: FieldSurvey;
        createdBeneficiary?: Beneficiary | null;
        createdRequests?: HelpRequest[];
        publicStats?: PublicStats;
        transparencyFeed?: TransparencyFeedItem[];
      };

      setFieldSurveys((prev) =>
        prev.map((s) => (s._id === surveyId ? res.survey : s))
      );

      if (res.createdBeneficiary) {
        setBeneficiaries((prev) => [res.createdBeneficiary!, ...prev]);
      }
      if (res.createdRequests && res.createdRequests.length > 0) {
        setRequests((prev) => [...res.createdRequests!, ...prev]);
      }
      if (res.publicStats) setPublicStats(res.publicStats);
      if (res.transparencyFeed) setTransparencyFeed(res.transparencyFeed);

      if (decision === "approve") {
        showToast(
          "success",
          `Survey ${surveyId} approved`,
          `Created ${res.createdRequests?.length || 1} verified request(s) ready for stock allocation.`
        );
      } else if (decision === "reject") {
        showToast("info", `Survey ${surveyId} marked as rejected`);
      } else {
        showToast("info", "Requested follow-up details from volunteer");
      }
    },
    [showToast]
  );

  const value: PortalContextValue = {
    currentUser,
    currentBeneficiary,
    currentVolunteer,
    adminStatus,
    publicStats,
    publicDonations,
    transparencyFeed,
    users,
    beneficiaries,
    villages,
    fieldVisits,
    fieldSurveys,
    requests,
    donations,
    inventory,
    volunteers,
    distributions,
    notifications,
    campaigns,
    collectionCenters,
    stockMovements,
    userNotifications,
    unreadCount,
    emergencyCampaign,
    toasts,
    language,
    setLanguage,
    tr,
    isOnline,
    offlineTestMode,
    setOfflineTestMode,
    pendingSyncCount,
    showToast,
    dismissToast,
    refreshPortal,
    login,
    demoLogin,
    setupAdmin,
    register,
    registerAssistedBeneficiary,
    logout,
    submitRequest,
    approveRequest,
    rejectRequest,
    submitDonation,
    setDonationStatus,
    addDonationToInventory,
    allocateToRequest,
    advanceDistributionStatus,
    addStockToInventory,
    adjustInventoryStock,
    createInventoryItem,
    removeInventoryItem,
    addCampaign,
    editCampaign,
    postCampaignUpdate,
    volunteerForCampaign,
    addCollectionCenter,
    editCollectionCenter,
    assignVolunteerToDistribution,
    unassignDistributionTask,
    toggleUserActive,
    updateProfile,
    markNotificationRead,
    markAllNotificationsRead,
    createVillage,
    assignFieldVisit,
    advanceFieldVisitStatus,
    submitFieldSurvey,
    deleteFieldSurvey,
    syncPendingSurveys,
    reviewFieldSurvey,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
};

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within a PortalProvider");
  }
  return ctx;
}
