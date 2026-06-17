export const statuses = {
  pending_review: { label: "Pending review", tone: "pending" },
  changes_requested: { label: "Changes requested", tone: "changes" },
  approved: { label: "Approved", tone: "approved" },
  rejected: { label: "Rejected", tone: "rejected" },
  suspended: { label: "Suspended", tone: "suspended" }
};

export const adminRoles = {
  super_admin: {
    label: "Super admin",
    actions: ["approve", "reject", "request_changes", "suspend", "reactivate", "edit"]
  },
  review_admin: {
    label: "Review admin",
    actions: ["approve", "reject", "request_changes"]
  },
  support_admin: {
    label: "Support admin",
    actions: []
  }
};

export const rejectionReasons = [
  "Business proof is unclear",
  "Store address cannot be verified",
  "Owner phone number mismatch",
  "Duplicate application",
  "Unsupported store category"
];

export const changeReasons = [
  "Upload clearer business proof photo",
  "Add complete store address",
  "Update owner contact details",
  "Add storefront or product photo",
  "Choose a more accurate category"
];

export const merchantApplications = [
  {
    id: "APP-1001",
    ownerName: "Alicia Tan",
    ownerPhone: "+60 12-883 1408",
    storeName: "Harbour Kopitiam",
    category: "Food & Beverage",
    location: "Bandar Sandakan, Sabah",
    storeType: "Physical store",
    submittedAt: "2026-05-27T09:20:00+08:00",
    status: "pending_review",
    businessProof: "SSM registration and storefront photo uploaded",
    logo: "HK",
    photos: ["Front counter", "Menu board", "Dining area"],
    merchantId: "",
    notification: "Not sent",
    history: [
      {
        adminId: "system",
        action: "submitted",
        at: "2026-05-27T09:20:00+08:00",
        previousStatus: "",
        newStatus: "pending_review",
        notes: "Merchant application received."
      }
    ]
  },
  {
    id: "APP-1002",
    ownerName: "Mohd Firdaus",
    ownerPhone: "+60 16-774 9221",
    storeName: "Batu Sapi Gadget",
    category: "Retail",
    location: "Batu Sapi Road, Sandakan",
    storeType: "Physical and online",
    submittedAt: "2026-05-28T14:45:00+08:00",
    status: "changes_requested",
    businessProof: "Store utility bill uploaded; business proof needs clearer image",
    logo: "BG",
    photos: ["Display shelf", "Counter"],
    merchantId: "",
    notification: "Changes requested via WhatsApp",
    history: [
      {
        adminId: "system",
        action: "submitted",
        at: "2026-05-28T14:45:00+08:00",
        previousStatus: "",
        newStatus: "pending_review",
        notes: "Merchant application received."
      },
      {
        adminId: "ADM-001",
        action: "request_changes",
        at: "2026-05-29T10:12:00+08:00",
        previousStatus: "pending_review",
        newStatus: "changes_requested",
        notes: "Upload clearer business proof photo."
      }
    ]
  },
  {
    id: "APP-1003",
    ownerName: "Jocelyn Wong",
    ownerPhone: "+60 11-2655 9012",
    storeName: "Sandakan Bloom Studio",
    category: "Beauty & Wellness",
    location: "Taman Mawar, Sandakan",
    storeType: "Online store",
    submittedAt: "2026-05-24T11:10:00+08:00",
    status: "approved",
    businessProof: "Business registration photo uploaded",
    logo: "SB",
    photos: ["Treatment room", "Product set"],
    merchantId: "RB-SDK-0526-1842",
    notification: "Approval sent with store ID",
    history: [
      {
        adminId: "system",
        action: "submitted",
        at: "2026-05-24T11:10:00+08:00",
        previousStatus: "",
        newStatus: "pending_review",
        notes: "Merchant application received."
      },
      {
        adminId: "ADM-001",
        action: "approve",
        at: "2026-05-25T16:05:00+08:00",
        previousStatus: "pending_review",
        newStatus: "approved",
        notes: "Basic KYC verified."
      }
    ]
  },
  {
    id: "APP-1004",
    ownerName: "Ravi Kumar",
    ownerPhone: "+60 17-812 4420",
    storeName: "Mile 4 Mart",
    category: "Grocery",
    location: "Mile 4, Sandakan",
    storeType: "Physical store",
    submittedAt: "2026-05-21T08:32:00+08:00",
    status: "rejected",
    businessProof: "Incomplete ownership document",
    logo: "M4",
    photos: ["Storefront"],
    merchantId: "",
    notification: "Rejection sent with reason",
    history: [
      {
        adminId: "system",
        action: "submitted",
        at: "2026-05-21T08:32:00+08:00",
        previousStatus: "",
        newStatus: "pending_review",
        notes: "Merchant application received."
      },
      {
        adminId: "ADM-002",
        action: "reject",
        at: "2026-05-22T09:18:00+08:00",
        previousStatus: "pending_review",
        newStatus: "rejected",
        notes: "Business proof is unclear."
      }
    ]
  },
  {
    id: "APP-1005",
    ownerName: "Liew Jun Hao",
    ownerPhone: "+60 13-742 6501",
    storeName: "Seaside Bike Rental",
    category: "Services",
    location: "Sim Sim, Sandakan",
    storeType: "Physical store",
    submittedAt: "2026-05-18T13:00:00+08:00",
    status: "suspended",
    businessProof: "Business permit photo uploaded",
    logo: "SR",
    photos: ["Rental bikes", "Shop exterior"],
    merchantId: "RB-SDK-0526-0971",
    notification: "Suspension sent",
    history: [
      {
        adminId: "system",
        action: "submitted",
        at: "2026-05-18T13:00:00+08:00",
        previousStatus: "",
        newStatus: "pending_review",
        notes: "Merchant application received."
      },
      {
        adminId: "ADM-001",
        action: "approve",
        at: "2026-05-19T12:08:00+08:00",
        previousStatus: "pending_review",
        newStatus: "approved",
        notes: "Basic KYC verified."
      },
      {
        adminId: "ADM-001",
        action: "suspend",
        at: "2026-05-30T18:22:00+08:00",
        previousStatus: "approved",
        newStatus: "suspended",
        notes: "Temporarily suspended during support review."
      }
    ]
  }
];

export function summarizeApplications(applications) {
  return Object.keys(statuses).reduce((summary, status) => {
    summary[status] = applications.filter((application) => application.status === status).length;
    return summary;
  }, {});
}

export function filterApplications(applications, { query = "", status = "all", category = "all", sort = "newest" } = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = applications.filter((application) => {
    const matchesQuery = [application.storeName, application.ownerName, application.ownerPhone, application.location]
      .join(" ")
      .toLowerCase()
      .includes(normalizedQuery);
    const matchesStatus = status === "all" || application.status === status;
    const matchesCategory = category === "all" || application.category === category;
    return matchesQuery && matchesStatus && matchesCategory;
  });

  return filtered.sort((a, b) => {
    const direction = sort === "oldest" ? 1 : -1;
    return (new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()) * direction;
  });
}

export function canPerform(role, action) {
  return Boolean(adminRoles[role]?.actions.includes(action));
}

export function generateStoreId(existingApplications, date = new Date()) {
  let bucketDate = new Date(date);
  const used = new Set(existingApplications.map((application) => application.merchantId).filter(Boolean));

  for (let dayOffset = 0; dayOffset < 3660; dayOffset += 1) {
    const year = String(bucketDate.getFullYear()).slice(-2);
    const month = String(bucketDate.getMonth() + 1).padStart(2, "0");
    const day = String(bucketDate.getDate()).padStart(2, "0");
    const bucket = `${year}${month}${day}`;

    for (let index = 1; index <= 999; index += 1) {
      const candidate = `RB-SDK-${bucket}-${String(index).padStart(3, "0")}`;
      if (!used.has(candidate)) {
        return candidate;
      }
    }

    bucketDate = new Date(bucketDate.getFullYear(), bucketDate.getMonth(), bucketDate.getDate() + 1);
  }

  throw new Error("No merchant IDs are available.");
}

export function transitionMerchant(application, action, { adminId, role, notes = "", existingApplications = [], now = new Date() }) {
  if (!canPerform(role, action)) {
    throw new Error("This admin role cannot perform that action.");
  }

  const trimmedNotes = notes.trim();
  const previousStatus = application.status;
  let newStatus = previousStatus;
  let merchantId = application.merchantId;
  let notification = application.notification;

  if (action === "approve") {
    if (!["pending_review", "changes_requested", "rejected"].includes(previousStatus)) {
      throw new Error("Only applications under review can be approved.");
    }
    newStatus = "approved";
    merchantId = merchantId || generateStoreId(existingApplications, now);
    notification = "Approval sent with store ID";
  }

  if (action === "reject") {
    if (!["pending_review", "changes_requested"].includes(previousStatus)) {
      throw new Error("Only applications under review can be rejected.");
    }
    if (!trimmedNotes) {
      throw new Error("A rejection reason is required.");
    }
    newStatus = "rejected";
    merchantId = "";
    notification = "Rejection sent with reason";
  }

  if (action === "request_changes") {
    if (!["pending_review", "changes_requested"].includes(previousStatus)) {
      throw new Error("Only applications under review can request changes.");
    }
    if (!trimmedNotes) {
      throw new Error("Change request notes are required.");
    }
    newStatus = "changes_requested";
    merchantId = "";
    notification = "Changes requested via WhatsApp";
  }

  if (action === "suspend") {
    if (previousStatus !== "approved") {
      throw new Error("Only approved merchants can be suspended.");
    }
    newStatus = "suspended";
    notification = "Suspension sent";
  }

  if (action === "reactivate") {
    if (previousStatus !== "suspended") {
      throw new Error("Only suspended merchants can be reactivated.");
    }
    newStatus = "approved";
    notification = "Reactivation sent";
  }

  return {
    ...application,
    status: newStatus,
    merchantId,
    notification,
    history: [
      ...application.history,
      {
        adminId,
        action,
        at: now.toISOString(),
        previousStatus,
        newStatus,
        notes: trimmedNotes || (action === "approve" ? "Basic KYC verified." : "")
      }
    ]
  };
}
