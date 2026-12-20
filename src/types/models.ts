export type UserRole = "Beneficiary" | "Donor" | "Volunteer" | "Administrator";

export type BeneficiaryType =
  | "Individual"
  | "Family"
  | "Old-Age Home"
  | "Orphanage"
  | "Ashram / Shelter"
  | "Village / Rural Community";

export type RequestStatus = "Pending" | "Approved" | "Rejected" | "Delivered";
export type DonationStatus = "Pending" | "Accepted" | "Collected" | "Rejected";
export type DeliveryStatus = "Allocated" | "Collected" | "Out for Delivery" | "Delivered";
export type UrgencyLevel = "Normal" | "Urgent" | "Critical";

export type DisasterType =
  | "Flood"
  | "Earthquake"
  | "Cyclone"
  | "Fire"
  | "Drought"
  | "Landslide"
  | "Pandemic";

export type CampaignUrgency = "Critical" | "High" | "Medium";
export type CampaignStatus = "Active" | "Closed";

export type InventoryCategory =
  | "Food"
  | "Water"
  | "Medicines"
  | "Clothing"
  | "Blankets"
  | "Hygiene"
  | "Other";

export type StockMovementType = "IN" | "OUT" | "ADJUST";

export type FieldVisitStatus = "Planned" | "In Progress" | "Completed";
export type FieldSurveyStatus =
  | "Draft"
  | "Pending Sync"
  | "Submitted"
  | "Verified"
  | "Rejected"
  | "Delivered";

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  address: string;
  location: string;
  latitude: number;
  longitude: number;
  active: boolean;
}

export interface AdminStatus {
  setupRequired: boolean;
  envConfigured: boolean;
}

export interface PublicStats {
  totalRequests: number;
  requestsDelivered: number;
  totalDonations: number;
  activeCampaignsCount: number;
  totalVolunteers: number;
  totalStockUnits: number;
}

export interface PublicDonationSummary {
  _id: string;
  donorName: string;
  anonymous: boolean;
  campaignId?: string | null;
  resourceType: string;
  quantity: number;
  monetaryAmount?: number;
  donationDate: string;
  status: DonationStatus;
  dropoffType?: "Pickup" | "Drop-off";
}

export interface TransparencyFeedItem {
  _id: string;
  resourceType: string;
  quantity: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  areaLabel: string;
  requestDate: string;
  campaignId?: string | null;
  timeline: RequestTimeline;
}

export interface Beneficiary {
  _id: string;
  userId: string | null;
  beneficiaryName: string;
  beneficiaryType: BeneficiaryType;
  address: string;
  contactNumber: string;
  contactPerson?: string;
  registrationNumber?: string;
  rationCardNumber?: string;
  age?: number;
  gender?: string;
  numberOfPeople?: number;
  numberOfChildren?: number;
  numberOfElderly?: number;
  numberOfStaff?: number;
  ageGroups?: string;
  specialNeeds?: string;
  village?: string;
  villageId?: string;
  panchayat?: string;
  taluk?: string;
  district?: string;
  nearestTown?: string;
  population?: number;
  households?: number;
  latitude?: number;
  longitude?: number;
  isAssisted?: boolean;
  createdByVolunteerId?: string | null;
}

export interface Village {
  _id: string;
  name: string;
  panchayat?: string;
  taluk: string;
  district: string;
  nearestTown?: string;
  population: number;
  households: number;
  contactPerson: string;
  phone: string;
  latitude: number;
  longitude: number;
  lastVisitDate: string | null;
  lastDeliveryDate: string | null;
}

export interface FieldVisit {
  _id: string;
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
  completedDate: string | null;
  status: FieldVisitStatus;
  route: string;
  notes?: string;
}

export interface SurveyItemNeeded {
  itemName: string;
  quantity: number;
}

export interface SurveyHouseholdEntry {
  id: string;
  headName: string;
  membersCount: number;
  childrenCount: number;
  elderlyCount: number;
  phone?: string;
  notes?: string;
  itemsNeeded: SurveyItemNeeded[];
}

export interface FieldSurvey {
  _id: string;
  visitId: string;
  volunteerId: string;
  villageId?: string | null;
  beneficiaryId?: string | null;
  beneficiaryType: BeneficiaryType;
  beneficiaryName: string;
  villageName: string;
  taluk: string;
  district: string;
  contactPerson: string;
  phone: string;
  households: SurveyHouseholdEntry[];
  itemsNeeded: SurveyItemNeeded[];
  peopleAffected: number;
  durationDays: number;
  urgency: UrgencyLevel;
  situationFlags: string[];
  notes: string;
  voiceTranscript: string;
  photos: string[];
  latitude: number;
  longitude: number;
  consentGiven: boolean;
  status: FieldSurveyStatus;
  adminFeedback?: string;
  rejectionReason?: string;
  createdRequestIds?: string[];
  collectedOffline?: boolean;
  createdAt: string;
  syncedAt: string | null;
}

export interface RequestTimeline {
  submitted: string | null;
  verified: string | null;
  allocated: string | null;
  outForDelivery: string | null;
  delivered: string | null;
}

export interface HelpRequest {
  _id: string;
  beneficiaryId: string;
  resourceType: string;
  quantity: number;
  description: string;
  requestDate: string;
  location: string;
  latitude: number;
  longitude: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  campaignId?: string | null;
  isPriority?: boolean;
  voiceInputUsed: boolean;
  rejectionReason: string;
  timeline: RequestTimeline;
  submittedBy?: string;
  submittedVia?: "Self" | "Volunteer Field Visit";
  peopleToServe?: number;
  durationDays?: number;
  fieldSurveyId?: string | null;
  photos?: string[];
  situationNotes?: string;
  situationFlags?: string[];
  verifiedByVolunteerId?: string | null;
}

export interface Donation {
  _id: string;
  donorId: string;
  donorName?: string;
  donorPhone?: string;
  donorEmail?: string;
  anonymous?: boolean;
  campaignId?: string | null;
  resourceType: string;
  quantity: number;
  monetaryAmount?: number;
  donationDate: string;
  status: DonationStatus;
  note: string;
  pickupAddress: string;
  dropoffType?: "Pickup" | "Drop-off";
  collectionCenterId?: string | null;
  addedToInventory: boolean;
}

export interface CollectionCenter {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  contactPerson: string;
  phone: string;
  openingHours: string;
}

export interface InventoryItem {
  _id: string;
  itemName: string;
  category: InventoryCategory;
  resourceType: string;
  unit: "kg" | "litres" | "packs" | "pieces" | string;
  availableQuantity: number;
  allocatedQuantity: number;
  reorderLevel: number;
  lowStockThreshold: number;
  expiryDate: string | null;
  collectionCenterId: string;
  storageLocation: string;
  campaignId?: string | null;
  lastUpdated: string;
}

export interface StockMovement {
  _id: string;
  inventoryId: string;
  type: StockMovementType;
  quantity: number;
  reference: string;
  campaignId?: string | null;
  reason?: string;
  performedBy: string;
  date: string;
}

export interface CampaignNeededItem {
  itemName: string;
  category: InventoryCategory;
  targetQuantity: number;
  receivedQuantity: number;
}

export interface CampaignUpdate {
  id: string;
  date: string;
  title: string;
  message: string;
}

export interface Campaign {
  _id: string;
  title: string;
  disasterType: DisasterType;
  area: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  startDate: string;
  endDate: string;
  description: string;
  urgency: CampaignUrgency;
  neededItems: CampaignNeededItem[];
  bannerImage: string;
  status: CampaignStatus;
  emergencyMode: boolean;
  createdBy: string;
  volunteersAssigned: string[];
  updates: CampaignUpdate[];
}

export interface Volunteer {
  _id: string;
  userId: string;
  skills: string;
  availability: "Weekdays" | "Weekends" | "Anytime";
  assignedTask: string[];
}

export interface Distribution {
  _id: string;
  requestId: string;
  volunteerId: string;
  collectionCenterId?: string;
  resourceType: string;
  quantity: number;
  distributionDate: string;
  deliveryStatus: DeliveryStatus;
  deliveryPhoto?: string | null;
  beneficiaryConfirmed?: boolean;
  confirmationCode?: string;
}

export interface PortalNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: "Pending" | "Approved" | "Rejected" | "Delivered";
  createdAt: string;
  read: boolean;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  message?: string;
}
