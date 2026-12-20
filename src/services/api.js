/**
 * Frontend API Service Layer
 * Communicates with the SevaSetu Express + MongoDB Atlas (Mongoose) REST API.
 * Authentication tokens are held strictly in JavaScript memory (never localStorage/sessionStorage).
 */

let inMemoryAuthToken = null;
let onUnauthorizedCallback = null;

export function setAuthToken(token) {
  inMemoryAuthToken = token || null;
}

export function getAuthToken() {
  return inMemoryAuthToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = typeof handler === "function" ? handler : null;
}

async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const res = await fetch(path, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && inMemoryAuthToken && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    const err = new Error(
      (data && data.error) || `Request failed with status ${res.status}`
    );
    if (data && data.suggestedCenter) {
      err.suggestedCenter = data.suggestedCenter;
    }
    err.status = res.status;
    throw err;
  }

  return data;
}

// ==================== PUBLIC & AUTH ====================

export function fetchPublicBootstrap() {
  return apiRequest("/api/public/bootstrap");
}

export function fetchPortalBootstrap() {
  return apiRequest("/api/portal/bootstrap");
}

export function fetchAdminStatus() {
  return apiRequest("/api/auth/admin-status");
}

export function setupInitialAdmin(payload) {
  return apiRequest("/api/auth/admin-setup", {
    method: "POST",
    body: payload,
  });
}

export function loginUser(credentials) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: {
      email: credentials.email,
      password: credentials.password,
    },
  });
}

export function demoLoginUser(role) {
  return apiRequest("/api/auth/demo", {
    method: "POST",
    body: { role },
  });
}

export function registerUser(payload) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: payload,
  });
}

// ==================== REQUESTS ====================

export function createRequest(payload) {
  return apiRequest("/api/requests", {
    method: "POST",
    body: payload,
  });
}

export function updateRequestStatus(requestId, status, reason = "") {
  return apiRequest(`/api/requests/${encodeURIComponent(requestId)}/status`, {
    method: "PATCH",
    body: { status, reason },
  });
}

// ==================== DONATIONS ====================

export function createPublicDonation(payload) {
  return apiRequest("/api/public/donations", {
    method: "POST",
    body: payload,
  });
}

export function createDonation(payload) {
  return apiRequest("/api/donations", {
    method: "POST",
    body: payload,
  });
}

export function updateDonationStatus(donationId, status) {
  return apiRequest(`/api/donations/${encodeURIComponent(donationId)}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function addDonationToInventoryApi(donationId) {
  return apiRequest(
    `/api/donations/${encodeURIComponent(donationId)}/add-to-inventory`,
    { method: "POST" }
  );
}

// ==================== INVENTORY ====================

export function createInventoryItemApi(payload) {
  return apiRequest("/api/inventory", {
    method: "POST",
    body: payload,
  });
}

export function updateInventoryItem(itemId, updates) {
  return apiRequest(`/api/inventory/${encodeURIComponent(itemId)}`, {
    method: "PUT",
    body: updates,
  });
}

export function deleteInventoryItem(itemId) {
  return apiRequest(`/api/inventory/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });
}

// ==================== ALLOCATIONS & DISTRIBUTIONS ====================

export function allocateResources(payload) {
  return apiRequest("/api/distributions/allocate", {
    method: "POST",
    body: payload,
  });
}

export function updateDistributionStatus(distributionId, status, proof = {}) {
  return apiRequest(
    `/api/distributions/${encodeURIComponent(distributionId)}/status`,
    {
      method: "PATCH",
      body: {
        status,
        deliveryPhoto: proof.deliveryPhoto,
        beneficiaryConfirmed: proof.beneficiaryConfirmed,
        confirmationCode: proof.confirmationCode,
      },
    }
  );
}

export function assignDistributionVolunteerApi(distributionId, volunteerId) {
  return apiRequest(
    `/api/distributions/${encodeURIComponent(distributionId)}/assign`,
    {
      method: "PATCH",
      body: { volunteerId },
    }
  );
}

// ==================== CAMPAIGNS & CENTERS ====================

export function createCampaign(payload) {
  return apiRequest("/api/campaigns", {
    method: "POST",
    body: payload,
  });
}

export function updateCampaign(campaignId, updates) {
  return apiRequest(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
    method: "PUT",
    body: updates,
  });
}

export function postCampaignUpdateApi(campaignId, title, message) {
  return apiRequest(
    `/api/campaigns/${encodeURIComponent(campaignId)}/updates`,
    {
      method: "POST",
      body: { title, message },
    }
  );
}

export function volunteerForCampaignApi(campaignId, volunteerId) {
  return apiRequest(
    `/api/campaigns/${encodeURIComponent(campaignId)}/volunteer`,
    {
      method: "POST",
      body: { volunteerId },
    }
  );
}

export function createCollectionCenter(payload) {
  return apiRequest("/api/collection-centers", {
    method: "POST",
    body: payload,
  });
}

export function updateCollectionCenter(centerId, updates) {
  return apiRequest(`/api/collection-centers/${encodeURIComponent(centerId)}`, {
    method: "PUT",
    body: updates,
  });
}

// ==================== USERS, PROFILE & NOTIFICATIONS ====================

export function toggleUserActiveApi(userId) {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}/toggle-active`, {
    method: "PATCH",
  });
}

export function updateUserProfile(updates) {
  return apiRequest("/api/profile", {
    method: "PUT",
    body: updates,
  });
}

export function markNotificationReadApi(notifId) {
  return apiRequest(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
    method: "PATCH",
  });
}

export function markAllNotificationsReadApi() {
  return apiRequest("/api/notifications/read-all", {
    method: "PATCH",
  });
}

// ==================== ASSISTED BENEFICIARIES, VILLAGES, FIELD VISITS & SURVEYS ====================

export function createAssistedBeneficiary(payload) {
  return apiRequest("/api/beneficiaries/assisted", {
    method: "POST",
    body: payload,
  });
}

export function createVillage(payload) {
  return apiRequest("/api/villages", {
    method: "POST",
    body: payload,
  });
}

export function createFieldVisit(payload) {
  return apiRequest("/api/field-visits", {
    method: "POST",
    body: payload,
  });
}

export function updateFieldVisitStatus(visitId, status) {
  return apiRequest(
    `/api/field-visits/${encodeURIComponent(visitId)}/status`,
    {
      method: "PATCH",
      body: { status },
    }
  );
}

export function createFieldSurvey(payload) {
  return apiRequest("/api/field-surveys", {
    method: "POST",
    body: payload,
  });
}

export function deleteFieldSurveyApi(surveyId) {
  return apiRequest(`/api/field-surveys/${encodeURIComponent(surveyId)}`, {
    method: "DELETE",
  });
}

export function reviewFieldSurvey(surveyId, decision, note = "") {
  return apiRequest(
    `/api/field-surveys/${encodeURIComponent(surveyId)}/review`,
    {
      method: "PATCH",
      body: { decision, note },
    }
  );
}

export function transcribeVoiceAudio(payload) {
  return apiRequest("/api/voice/transcribe", {
    method: "POST",
    body: payload,
  });
}

// ==================== HEALTH, TASKS, DISASTERS & EXTRA CRUD ====================

export function fetchHealthStatus() {
  return apiRequest("/api/health");
}

export function fetchRequestsList() {
  return apiRequest("/api/requests");
}

export function updateRequestDetails(requestId, updates) {
  return apiRequest(`/api/requests/${encodeURIComponent(requestId)}`, {
    method: "PUT",
    body: updates,
  });
}

export function assignRequestToVolunteer(requestId, volunteerId, notes = "") {
  return apiRequest(`/api/requests/${encodeURIComponent(requestId)}/assign`, {
    method: "POST",
    body: { volunteerId, notes },
  });
}

export function deleteRequestApi(requestId) {
  return apiRequest(`/api/requests/${encodeURIComponent(requestId)}`, {
    method: "DELETE",
  });
}

export function fetchDonationsList() {
  return apiRequest("/api/donations");
}

export function updateDonationDetails(donationId, updates) {
  return apiRequest(`/api/donations/${encodeURIComponent(donationId)}`, {
    method: "PUT",
    body: updates,
  });
}

export function deleteDonationApi(donationId) {
  return apiRequest(`/api/donations/${encodeURIComponent(donationId)}`, {
    method: "DELETE",
  });
}

export function fetchDisasters() {
  return apiRequest("/api/disasters");
}

export function deleteCampaignApi(campaignId) {
  return apiRequest(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
    method: "DELETE",
  });
}

export function fetchTasks() {
  return apiRequest("/api/tasks");
}

export function createTaskApi(payload) {
  return apiRequest("/api/tasks", {
    method: "POST",
    body: payload,
  });
}

export function updateTaskApi(taskId, updates) {
  return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: "PUT",
    body: updates,
  });
}

export function updateTaskStatusApi(taskId, status, proof = {}) {
  return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}/status`, {
    method: "PATCH",
    body: { status, ...proof },
  });
}

export function deleteTaskApi(taskId) {
  return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: "DELETE",
  });
}

export function fetchUsersList() {
  return apiRequest("/api/users");
}

export function deleteUserApi(userId) {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

export function fetchInventoryList() {
  return apiRequest("/api/inventory");
}

export function fetchDistributionsList() {
  return apiRequest("/api/distributions");
}

export function deleteDistributionApi(distributionId) {
  return apiRequest(`/api/distributions/${encodeURIComponent(distributionId)}`, {
    method: "DELETE",
  });
}

export function deleteNotificationApi(notifId) {
  return apiRequest(`/api/notifications/${encodeURIComponent(notifId)}`, {
    method: "DELETE",
  });
}

