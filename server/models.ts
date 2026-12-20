import mongoose, { Schema, type Model } from "mongoose";

// Enforce strict query casting; all route filters are explicitly built from validated primitives
mongoose.set("strictQuery", true);

const baseOptions = {
  versionKey: false as const,
  timestamps: true,
};

// 1. Users
export interface IUserDoc {
  _id: string;
  name: string;
  email: string;
  passwordHash?: string | null;
  phone: string;
  role: "Beneficiary" | "Donor" | "Volunteer" | "Administrator";
  address: string;
  location: string;
  latitude: number;
  longitude: number;
  active: boolean;
}

const UserSchema = new Schema<IUserDoc>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    passwordHash: { type: String, default: null, select: false },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    role: {
      type: String,
      required: true,
      enum: ["Beneficiary", "Donor", "Volunteer", "Administrator"],
      index: true,
    },
    address: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    active: { type: Boolean, default: true, index: true },
  },
  { ...baseOptions, collection: "users" }
);

// 2. Beneficiaries (supporting profile records for Individuals, Families, Homes, Villages)
export interface IBeneficiaryDoc {
  _id: string;
  userId?: string | null;
  beneficiaryName: string;
  beneficiaryType:
    | "Individual"
    | "Family"
    | "Old-Age Home"
    | "Orphanage"
    | "Ashram / Shelter"
    | "Village / Rural Community";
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
  isAssisted: boolean;
  createdByVolunteerId?: string | null;
}

const BeneficiarySchema = new Schema<IBeneficiaryDoc>(
  {
    _id: { type: String, required: true },
    userId: { type: String, ref: "User", default: null, index: true },
    beneficiaryName: { type: String, required: true, trim: true },
    beneficiaryType: {
      type: String,
      required: true,
      enum: [
        "Individual",
        "Family",
        "Old-Age Home",
        "Orphanage",
        "Ashram / Shelter",
        "Village / Rural Community",
      ],
    },
    address: { type: String, default: "", trim: true },
    contactNumber: { type: String, default: "", trim: true },
    contactPerson: { type: String },
    registrationNumber: { type: String },
    rationCardNumber: { type: String },
    age: { type: Number },
    gender: { type: String },
    numberOfPeople: { type: Number },
    numberOfChildren: { type: Number },
    numberOfElderly: { type: Number },
    numberOfStaff: { type: Number },
    ageGroups: { type: String },
    specialNeeds: { type: String },
    village: { type: String },
    villageId: { type: String },
    panchayat: { type: String },
    taluk: { type: String },
    district: { type: String },
    nearestTown: { type: String },
    population: { type: Number },
    households: { type: Number },
    latitude: { type: Number },
    longitude: { type: Number },
    isAssisted: { type: Boolean, default: false },
    createdByVolunteerId: { type: String, default: null, index: true },
  },
  { ...baseOptions, collection: "beneficiaries" }
);

// 3. Requests
export interface IRequestTimeline {
  submitted: string | null;
  verified: string | null;
  allocated: string | null;
  outForDelivery: string | null;
  delivered: string | null;
}

export interface IRequestDoc {
  _id: string;
  beneficiaryId: string;
  resourceType: string;
  quantity: number;
  description: string;
  requestDate: string;
  location: string;
  latitude: number;
  longitude: number;
  urgency: "Normal" | "Urgent" | "Critical";
  status: "Pending" | "Approved" | "Rejected" | "Delivered";
  campaignId?: string | null;
  isPriority: boolean;
  voiceInputUsed: boolean;
  rejectionReason: string;
  timeline: IRequestTimeline;
  submittedBy?: string | null;
  submittedVia: "Self" | "Volunteer Field Visit";
  peopleToServe?: number | null;
  durationDays?: number | null;
  fieldSurveyId?: string | null;
  photos: string[];
  situationNotes?: string | null;
  situationFlags: string[];
  verifiedByVolunteerId?: string | null;
  assignedVolunteerId?: string | null;
}

const RequestSchema = new Schema<IRequestDoc>(
  {
    _id: { type: String, required: true },
    beneficiaryId: { type: String, ref: "Beneficiary", required: true, index: true },
    resourceType: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    description: { type: String, default: "" },
    requestDate: { type: String, required: true, index: true },
    location: { type: String, required: true },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    urgency: { type: String, enum: ["Normal", "Urgent", "Critical"], default: "Normal" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Delivered"],
      default: "Pending",
      index: true,
    },
    campaignId: { type: String, default: null, index: true },
    isPriority: { type: Boolean, default: false },
    voiceInputUsed: { type: Boolean, default: false },
    rejectionReason: { type: String, default: "" },
    timeline: {
      submitted: { type: String, default: null },
      verified: { type: String, default: null },
      allocated: { type: String, default: null },
      outForDelivery: { type: String, default: null },
      delivered: { type: String, default: null },
    },
    submittedBy: { type: String, default: null },
    submittedVia: {
      type: String,
      enum: ["Self", "Volunteer Field Visit"],
      default: "Self",
    },
    peopleToServe: { type: Number, default: null },
    durationDays: { type: Number, default: null },
    fieldSurveyId: { type: String, default: null },
    photos: { type: [String], default: [] },
    situationNotes: { type: String, default: null },
    situationFlags: { type: [String], default: [] },
    verifiedByVolunteerId: { type: String, default: null },
    assignedVolunteerId: { type: String, default: null, index: true },
  },
  { ...baseOptions, collection: "requests" }
);

// 4. Donations
export interface IDonationDoc {
  _id: string;
  donorId: string;
  donorName?: string | null;
  donorPhone?: string | null;
  donorEmail?: string | null;
  anonymous: boolean;
  campaignId?: string | null;
  resourceType: string;
  quantity: number;
  monetaryAmount: number;
  donationDate: string;
  status: "Pending" | "Accepted" | "Collected" | "Rejected";
  note: string;
  pickupAddress: string;
  dropoffType: "Pickup" | "Drop-off";
  collectionCenterId?: string | null;
  addedToInventory: boolean;
}

const DonationSchema = new Schema<IDonationDoc>(
  {
    _id: { type: String, required: true },
    donorId: { type: String, ref: "User", required: true, index: true },
    donorName: { type: String, default: null },
    donorPhone: { type: String, default: null },
    donorEmail: { type: String, default: null },
    anonymous: { type: Boolean, default: false },
    campaignId: { type: String, default: null, index: true },
    resourceType: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    monetaryAmount: { type: Number, default: 0, min: 0 },
    donationDate: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Collected", "Rejected"],
      default: "Pending",
      index: true,
    },
    note: { type: String, default: "" },
    pickupAddress: { type: String, default: "" },
    dropoffType: { type: String, enum: ["Pickup", "Drop-off"], default: "Pickup" },
    collectionCenterId: { type: String, default: null },
    addedToInventory: { type: Boolean, default: false },
  },
  { ...baseOptions, collection: "donations" }
);

// 5. Disasters (Campaigns)
export interface IDisasterNeededItem {
  itemName: string;
  category: "Food" | "Water" | "Medicines" | "Clothing" | "Blankets" | "Hygiene" | "Other";
  targetQuantity: number;
  receivedQuantity: number;
}

export interface IDisasterUpdate {
  id: string;
  date: string;
  title: string;
  message: string;
}

export interface IDisasterDoc {
  _id: string;
  title: string;
  disasterType: "Flood" | "Earthquake" | "Cyclone" | "Fire" | "Drought" | "Landslide" | "Pandemic";
  area: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  startDate: string;
  endDate: string;
  description: string;
  urgency: "Critical" | "High" | "Medium";
  neededItems: IDisasterNeededItem[];
  bannerImage: string;
  status: "Active" | "Closed";
  emergencyMode: boolean;
  createdBy: string;
  volunteersAssigned: string[];
  updates: IDisasterUpdate[];
}

const DisasterSchema = new Schema<IDisasterDoc>(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    disasterType: {
      type: String,
      required: true,
      enum: ["Flood", "Earthquake", "Cyclone", "Fire", "Drought", "Landslide", "Pandemic"],
    },
    area: { type: String, required: true, trim: true },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    radiusKm: { type: Number, default: 15 },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    description: { type: String, default: "" },
    urgency: { type: String, enum: ["Critical", "High", "Medium"], default: "High" },
    neededItems: [
      {
        _id: false,
        itemName: { type: String, required: true },
        category: {
          type: String,
          enum: ["Food", "Water", "Medicines", "Clothing", "Blankets", "Hygiene", "Other"],
          default: "Other",
        },
        targetQuantity: { type: Number, default: 0 },
        receivedQuantity: { type: Number, default: 0 },
      },
    ],
    bannerImage: { type: String, default: "" },
    status: { type: String, enum: ["Active", "Closed"], default: "Active", index: true },
    emergencyMode: { type: Boolean, default: false, index: true },
    createdBy: { type: String, required: true },
    volunteersAssigned: { type: [String], default: [] },
    updates: [
      {
        _id: false,
        id: { type: String, required: true },
        date: { type: String, required: true },
        title: { type: String, required: true },
        message: { type: String, required: true },
      },
    ],
  },
  { ...baseOptions, collection: "disasters" }
);

// 6. Volunteers
export interface IVolunteerDoc {
  _id: string;
  userId: string;
  skills: string;
  availability: "Weekdays" | "Weekends" | "Anytime";
  assignedTask: string[];
}

const VolunteerSchema = new Schema<IVolunteerDoc>(
  {
    _id: { type: String, required: true },
    userId: { type: String, ref: "User", required: true, unique: true, index: true },
    skills: { type: String, default: "" },
    availability: {
      type: String,
      enum: ["Weekdays", "Weekends", "Anytime"],
      default: "Anytime",
    },
    assignedTask: { type: [String], default: [] },
  },
  { ...baseOptions, collection: "volunteers" }
);

// 7. Tasks (dedicated Mongoose collection linking Volunteers, Requests, and Distributions)
export type TaskStatus =
  | "Assigned"
  | "Accepted"
  | "Collected"
  | "In Transit"
  | "Completed"
  | "Cancelled";

export interface ITaskDoc {
  _id: string;
  title: string;
  description: string;
  requestId?: string | null;
  distributionId?: string | null;
  volunteerId: string;
  assignedBy?: string | null;
  collectionCenterId?: string | null;
  resourceType?: string | null;
  quantity?: number | null;
  status: TaskStatus;
  priority: "Normal" | "Urgent" | "Critical";
  dueDate?: string | null;
  completedAt?: string | null;
  notes?: string;
  deliveryPhoto?: string | null;
  beneficiaryConfirmed?: boolean;
  confirmationCode?: string | null;
}

const TaskSchema = new Schema<ITaskDoc>(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    requestId: { type: String, default: null, index: true },
    distributionId: { type: String, default: null, index: true },
    volunteerId: { type: String, required: true, index: true },
    assignedBy: { type: String, default: null },
    collectionCenterId: { type: String, default: null },
    resourceType: { type: String, default: null },
    quantity: { type: Number, default: null },
    status: {
      type: String,
      enum: ["Assigned", "Accepted", "Collected", "In Transit", "Completed", "Cancelled"],
      default: "Assigned",
      index: true,
    },
    priority: { type: String, enum: ["Normal", "Urgent", "Critical"], default: "Normal" },
    dueDate: { type: String, default: null },
    completedAt: { type: String, default: null },
    notes: { type: String, default: "" },
    deliveryPhoto: { type: String, default: null },
    beneficiaryConfirmed: { type: Boolean, default: false },
    confirmationCode: { type: String, default: null },
  },
  { ...baseOptions, collection: "tasks" }
);

// 8. Inventory (STRICTLY Administrator-only)
export interface IInventoryDoc {
  _id: string;
  itemName: string;
  category: "Food" | "Water" | "Medicines" | "Clothing" | "Blankets" | "Hygiene" | "Other";
  resourceType: string;
  unit: string;
  availableQuantity: number;
  allocatedQuantity: number;
  reorderLevel: number;
  lowStockThreshold: number;
  expiryDate?: string | null;
  collectionCenterId: string;
  storageLocation: string;
  campaignId?: string | null;
  sourceDonationIds?: string[];
  lastUpdated: string;
}

const InventorySchema = new Schema<IInventoryDoc>(
  {
    _id: { type: String, required: true },
    itemName: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ["Food", "Water", "Medicines", "Clothing", "Blankets", "Hygiene", "Other"],
    },
    resourceType: { type: String, required: true, trim: true, index: true },
    unit: { type: String, required: true, default: "units" },
    availableQuantity: { type: Number, required: true, default: 0, min: 0 },
    allocatedQuantity: { type: Number, required: true, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 20, min: 0 },
    lowStockThreshold: { type: Number, default: 20, min: 0 },
    expiryDate: { type: String, default: null },
    collectionCenterId: { type: String, required: true, index: true },
    storageLocation: { type: String, required: true },
    campaignId: { type: String, default: null },
    sourceDonationIds: { type: [{ type: String, ref: "Donation" }], default: [] },
    lastUpdated: { type: String, required: true },
  },
  { ...baseOptions, collection: "inventory" }
);

// 9. Stock Movements (Administrator-only audit ledger)
export interface IStockMovementDoc {
  _id: string;
  inventoryId: string;
  type: "IN" | "OUT" | "ADJUST";
  quantity: number;
  reference: string;
  campaignId?: string | null;
  reason?: string | null;
  performedBy: string;
  date: string;
}

const StockMovementSchema = new Schema<IStockMovementDoc>(
  {
    _id: { type: String, required: true },
    inventoryId: { type: String, required: true, index: true },
    type: { type: String, enum: ["IN", "OUT", "ADJUST"], required: true },
    quantity: { type: Number, required: true },
    reference: { type: String, required: true },
    campaignId: { type: String, default: null },
    reason: { type: String, default: null },
    performedBy: { type: String, required: true },
    date: { type: String, required: true, index: true },
  },
  { ...baseOptions, collection: "stock_movements" }
);

// 10. Distributions
export interface IDistributionDoc {
  _id: string;
  requestId: string;
  volunteerId: string;
  collectionCenterId?: string | null;
  resourceType: string;
  quantity: number;
  distributionDate: string;
  deliveryStatus: "Allocated" | "Collected" | "Out for Delivery" | "Delivered";
  deliveryPhoto?: string | null;
  beneficiaryConfirmed: boolean;
  confirmationCode?: string | null;
}

const DistributionSchema = new Schema<IDistributionDoc>(
  {
    _id: { type: String, required: true },
    requestId: { type: String, ref: "Request", required: true, index: true },
    volunteerId: { type: String, ref: "Volunteer", default: "", index: true },
    collectionCenterId: { type: String, default: null },
    resourceType: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    distributionDate: { type: String, required: true, index: true },
    deliveryStatus: {
      type: String,
      enum: ["Allocated", "Collected", "Out for Delivery", "Delivered"],
      default: "Allocated",
      index: true,
    },
    deliveryPhoto: { type: String, default: null },
    beneficiaryConfirmed: { type: Boolean, default: false },
    confirmationCode: { type: String, default: null },
  },
  { ...baseOptions, collection: "distributions" }
);

// 11. Notifications
export interface INotificationDoc {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: "Pending" | "Approved" | "Rejected" | "Delivered";
  createdAt: string;
  read: boolean;
}

const NotificationSchema = new Schema<INotificationDoc>(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Delivered"],
      default: "Pending",
    },
    createdAt: { type: String, required: true, index: true },
    read: { type: Boolean, default: false, index: true },
  },
  { versionKey: false, collection: "notifications" }
);

// 12. Collection Centers
export interface ICollectionCenterDoc {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  contactPerson: string;
  phone: string;
  openingHours: string;
}

const CollectionCenterSchema = new Schema<ICollectionCenterDoc>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    contactPerson: { type: String, default: "" },
    phone: { type: String, default: "" },
    openingHours: { type: String, default: "8:00 AM - 8:00 PM" },
  },
  { ...baseOptions, collection: "collection_centers" }
);

// 13. Villages
export interface IVillageDoc {
  _id: string;
  name: string;
  panchayat?: string | null;
  taluk: string;
  district: string;
  nearestTown?: string | null;
  population: number;
  households: number;
  contactPerson: string;
  phone: string;
  latitude: number;
  longitude: number;
  lastVisitDate?: string | null;
  lastDeliveryDate?: string | null;
}

const VillageSchema = new Schema<IVillageDoc>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    panchayat: { type: String, default: null },
    taluk: { type: String, required: true },
    district: { type: String, required: true },
    nearestTown: { type: String, default: null },
    population: { type: Number, default: 0 },
    households: { type: Number, default: 0 },
    contactPerson: { type: String, default: "" },
    phone: { type: String, default: "" },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    lastVisitDate: { type: String, default: null },
    lastDeliveryDate: { type: String, default: null },
  },
  { ...baseOptions, collection: "villages" }
);

// 14. Field Visits
export interface IFieldVisitDoc {
  _id: string;
  villageId?: string | null;
  beneficiaryId?: string | null;
  targetType: "Village" | "Institution";
  targetName: string;
  taluk?: string | null;
  district?: string | null;
  latitude: number;
  longitude: number;
  volunteerId: string;
  plannedDate: string;
  completedDate?: string | null;
  status: "Planned" | "In Progress" | "Completed";
  route: string;
  notes?: string | null;
}

const FieldVisitSchema = new Schema<IFieldVisitDoc>(
  {
    _id: { type: String, required: true },
    villageId: { type: String, default: null },
    beneficiaryId: { type: String, default: null },
    targetType: { type: String, enum: ["Village", "Institution"], default: "Village" },
    targetName: { type: String, required: true },
    taluk: { type: String, default: null },
    district: { type: String, default: null },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    volunteerId: { type: String, required: true, index: true },
    plannedDate: { type: String, required: true },
    completedDate: { type: String, default: null },
    status: { type: String, enum: ["Planned", "In Progress", "Completed"], default: "Planned" },
    route: { type: String, default: "" },
    notes: { type: String, default: null },
  },
  { ...baseOptions, collection: "field_visits" }
);

// 15. Field Surveys
export interface IFieldSurveyDoc {
  _id: string;
  visitId: string;
  volunteerId: string;
  villageId?: string | null;
  beneficiaryId?: string | null;
  beneficiaryType:
    | "Individual"
    | "Family"
    | "Old-Age Home"
    | "Orphanage"
    | "Ashram / Shelter"
    | "Village / Rural Community";
  beneficiaryName: string;
  villageName: string;
  taluk: string;
  district: string;
  contactPerson: string;
  phone: string;
  households: Array<Record<string, unknown>>;
  itemsNeeded: Array<{ itemName: string; quantity: number }>;
  peopleAffected: number;
  durationDays: number;
  urgency: "Normal" | "Urgent" | "Critical";
  situationFlags: string[];
  notes: string;
  voiceTranscript: string;
  photos: string[];
  latitude: number;
  longitude: number;
  consentGiven: boolean;
  status: "Draft" | "Pending Sync" | "Submitted" | "Verified" | "Rejected" | "Delivered";
  adminFeedback?: string | null;
  rejectionReason?: string | null;
  createdRequestIds: string[];
  collectedOffline: boolean;
  createdAt: string;
  syncedAt?: string | null;
}

const FieldSurveySchema = new Schema<IFieldSurveyDoc>(
  {
    _id: { type: String, required: true },
    visitId: { type: String, default: "" },
    volunteerId: { type: String, required: true, index: true },
    villageId: { type: String, default: null },
    beneficiaryId: { type: String, default: null },
    beneficiaryType: {
      type: String,
      required: true,
      enum: [
        "Individual",
        "Family",
        "Old-Age Home",
        "Orphanage",
        "Ashram / Shelter",
        "Village / Rural Community",
      ],
    },
    beneficiaryName: { type: String, required: true },
    villageName: { type: String, default: "" },
    taluk: { type: String, default: "" },
    district: { type: String, default: "" },
    contactPerson: { type: String, default: "" },
    phone: { type: String, default: "" },
    households: { type: Schema.Types.Mixed, default: [] },
    itemsNeeded: [
      {
        _id: false,
        itemName: { type: String, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    peopleAffected: { type: Number, default: 1 },
    durationDays: { type: Number, default: 3 },
    urgency: { type: String, enum: ["Normal", "Urgent", "Critical"], default: "Normal" },
    situationFlags: { type: [String], default: [] },
    notes: { type: String, default: "" },
    voiceTranscript: { type: String, default: "" },
    photos: { type: [String], default: [] },
    latitude: { type: Number, default: 15.8497 },
    longitude: { type: Number, default: 74.4977 },
    consentGiven: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["Draft", "Pending Sync", "Submitted", "Verified", "Rejected", "Delivered"],
      default: "Submitted",
      index: true,
    },
    adminFeedback: { type: String, default: null },
    rejectionReason: { type: String, default: null },
    createdRequestIds: { type: [String], default: [] },
    collectedOffline: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    syncedAt: { type: String, default: null },
  },
  { versionKey: false, collection: "field_surveys" }
);

function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const UserModel = getOrCreateModel<IUserDoc>("User", UserSchema);
export const BeneficiaryModel = getOrCreateModel<IBeneficiaryDoc>("Beneficiary", BeneficiarySchema);
export const RequestModel = getOrCreateModel<IRequestDoc>("Request", RequestSchema);
export const DonationModel = getOrCreateModel<IDonationDoc>("Donation", DonationSchema);
export const DisasterModel = getOrCreateModel<IDisasterDoc>("Disaster", DisasterSchema);
export const VolunteerModel = getOrCreateModel<IVolunteerDoc>("Volunteer", VolunteerSchema);
export const TaskModel = getOrCreateModel<ITaskDoc>("Task", TaskSchema);
export const InventoryModel = getOrCreateModel<IInventoryDoc>("Inventory", InventorySchema);
export const StockMovementModel = getOrCreateModel<IStockMovementDoc>("StockMovement", StockMovementSchema);
export const DistributionModel = getOrCreateModel<IDistributionDoc>("Distribution", DistributionSchema);
export const NotificationModel = getOrCreateModel<INotificationDoc>("Notification", NotificationSchema);
export const CollectionCenterModel = getOrCreateModel<ICollectionCenterDoc>("CollectionCenter", CollectionCenterSchema);
export const VillageModel = getOrCreateModel<IVillageDoc>("Village", VillageSchema);
export const FieldVisitModel = getOrCreateModel<IFieldVisitDoc>("FieldVisit", FieldVisitSchema);
export const FieldSurveyModel = getOrCreateModel<IFieldSurveyDoc>("FieldSurvey", FieldSurveySchema);
