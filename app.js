import {
  adminRoles,
  changeReasons,
  filterApplications,
  merchantApplications,
  rejectionReasons,
  statuses,
  summarizeApplications,
  transitionMerchant
} from "./app-core.mjs";

const state = {
  authenticated: false,
  role: "super_admin",
  adminId: "ADM-001",
  applications: structuredClone(merchantApplications),
  selectedId: "APP-1001",
  filterStatus: "pending_review",
  filterCategory: "all",
  sort: "newest",
  search: "",
  modal: null,
  lastApprovedId: ""
};

const app = document.querySelector("#app");

function formatDate(value) {
  return new Intl.DateTimeFormat("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function currentApplication() {
  return state.applications.find((application) => application.id === state.selectedId) || state.applications[0];
}

function categories() {
  return [...new Set(state.applications.map((application) => application.category))];
}

function statusPill(status) {
  const item = statuses[status];
  return `<span class="pill ${item.tone}">${item.label}</span>`;
}

function renderLogin() {
  app.innerHTML = `
    <main class="login-screen">
      <section class="brand-panel">
        <div class="app-mark">RB</div>
        <p class="eyebrow">RewardsBah Admin</p>
        <h1>Merchant approval for Sandakan stores.</h1>
        <p class="lead">Review Basic KYC, approve real merchants, and activate store IDs from your phone.</p>
      </section>

      <form class="login-form" data-action="login">
        <label>
          Admin phone or email
          <input value="admin@rewardsbah.my" autocomplete="username" />
        </label>
        <label>
          Password
          <input type="password" value="rewardsbah" autocomplete="current-password" />
        </label>
        <label>
          Admin role
          <select data-role-select>
            ${Object.entries(adminRoles)
              .map(([key, role]) => `<option value="${key}" ${key === state.role ? "selected" : ""}>${role.label}</option>`)
              .join("")}
          </select>
        </label>
        <button class="primary-button" type="submit">Sign in</button>
      </form>
    </main>
  `;
}

function renderDashboard() {
  const summary = summarizeApplications(state.applications);
  const application = currentApplication();
  const list = filterApplications(state.applications, {
    query: state.search,
    status: state.filterStatus,
    category: state.filterCategory,
    sort: state.sort
  });

  app.innerHTML = `
    <header class="top-bar">
      <div>
        <p class="eyebrow">Mobile admin</p>
        <h1>Merchant Review</h1>
      </div>
      <button class="icon-button" data-action="logout" aria-label="Log out">Exit</button>
    </header>

    <main class="mobile-layout">
      <section class="summary-strip" aria-label="Merchant approval counts">
        ${Object.entries(statuses)
          .map(
            ([key, status]) => `
              <button class="metric ${state.filterStatus === key ? "active" : ""}" data-status="${key}">
                <strong>${summary[key]}</strong>
                <span>${status.label}</span>
              </button>
            `
          )
          .join("")}
      </section>

      <section class="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Applications</p>
            <h2>Review queue</h2>
          </div>
          <button class="ghost-button" data-status="all">All</button>
        </div>

        <label class="search-box">
          <span>Search</span>
          <input data-search value="${state.search}" placeholder="Store, owner, phone, location" />
        </label>

        <div class="filters">
          <select data-filter="category">
            <option value="all">All categories</option>
            ${categories()
              .map((category) => `<option value="${category}" ${category === state.filterCategory ? "selected" : ""}>${category}</option>`)
              .join("")}
          </select>
          <select data-filter="sort">
            <option value="newest" ${state.sort === "newest" ? "selected" : ""}>Newest first</option>
            <option value="oldest" ${state.sort === "oldest" ? "selected" : ""}>Oldest first</option>
          </select>
        </div>

        <div class="application-list">
          ${
            list.length
              ? list.map(renderApplicationButton).join("")
              : `<div class="empty-state">No merchant applications match this filter.</div>`
          }
        </div>
      </section>

      <section class="panel detail-panel">
        ${renderApplicationDetail(application)}
      </section>
    </main>

    ${state.modal ? renderModal(application) : ""}
  `;
}

function renderApplicationButton(application) {
  return `
    <button class="application-row ${application.id === state.selectedId ? "selected" : ""}" data-select="${application.id}">
      <span class="avatar">${application.logo}</span>
      <span class="row-copy">
        <strong>${application.storeName}</strong>
        <small>${application.ownerName} · ${application.category}</small>
      </span>
      ${statusPill(application.status)}
    </button>
  `;
}

function renderApplicationDetail(application) {
  if (!application) {
    return `<div class="empty-state">Select an application to review.</div>`;
  }

  const photos = application.photos.map((photo) => `<span class="photo-chip">${photo}</span>`).join("");
  const canApprove = ["pending_review", "changes_requested", "rejected"].includes(application.status);
  const canRejectOrRequest = ["pending_review", "changes_requested"].includes(application.status);
  const canSuspend = application.status === "approved";
  const canReactivate = application.status === "suspended";
  const canAct = adminRoles[state.role].actions.length > 0;

  return `
    <div class="detail-header">
      <span class="avatar large">${application.logo}</span>
      <div>
        <p class="eyebrow">${application.id}</p>
        <h2>${application.storeName}</h2>
        ${statusPill(application.status)}
      </div>
    </div>

    <div class="info-grid">
      <div><span>Owner</span><strong>${application.ownerName}</strong></div>
      <div><span>Phone</span><strong>${application.ownerPhone}</strong></div>
      <div><span>Category</span><strong>${application.category}</strong></div>
      <div><span>Store type</span><strong>${application.storeType}</strong></div>
      <div class="wide"><span>Address / location</span><strong>${application.location}</strong></div>
      <div class="wide"><span>Submitted</span><strong>${formatDate(application.submittedAt)}</strong></div>
      <div class="wide"><span>Merchant store ID</span><strong>${application.merchantId || "Generated after approval"}</strong></div>
      <div class="wide"><span>Notification</span><strong>${application.notification}</strong></div>
    </div>

    <div class="proof-panel">
      <div>
        <span>Business proof photo</span>
        <strong>${application.businessProof}</strong>
      </div>
      <div class="proof-image">${application.logo}</div>
    </div>

    <div>
      <p class="small-title">Submitted photos</p>
      <div class="photo-list">${photos}</div>
    </div>

    <div class="action-grid">
      <button class="primary-button" data-modal="approve" ${!canAct || !canApprove ? "disabled" : ""}>Approve</button>
      <button class="warning-button" data-modal="request_changes" ${!canAct || !canRejectOrRequest ? "disabled" : ""}>Request changes</button>
      <button class="danger-button" data-modal="reject" ${!canAct || !canRejectOrRequest ? "disabled" : ""}>Reject</button>
      <button class="ghost-button" data-modal="${canReactivate ? "reactivate" : "suspend"}" ${!canAct || (!canSuspend && !canReactivate) ? "disabled" : ""}>
        ${canReactivate ? "Reactivate" : "Suspend"}
      </button>
    </div>

    <div class="history">
      <p class="small-title">Review history</p>
      ${application.history
        .slice()
        .reverse()
        .map(
          (item) => `
            <article class="history-item">
              <strong>${item.action.replace("_", " ")}</strong>
              <span>${formatDate(item.at)} · ${item.adminId}</span>
              <p>${item.notes || "No notes"}</p>
              <small>${item.previousStatus || "new"} → ${item.newStatus}</small>
            </article>
          `
        )
        .join("")}
    </div>
  `;
}

function renderModal(application) {
  const config = {
    approve: {
      title: "Approve merchant?",
      body: `This will generate an active store ID for ${application.storeName}.`,
      options: ["Basic KYC verified.", "Owner phone and business proof verified."],
      button: "Approve merchant",
      tone: "primary-button"
    },
    reject: {
      title: "Reject application",
      body: "Choose a rejection reason. A reason is required.",
      options: rejectionReasons,
      button: "Reject application",
      tone: "danger-button"
    },
    request_changes: {
      title: "Request changes",
      body: "Tell the merchant what must be corrected before review can continue.",
      options: changeReasons,
      button: "Send request",
      tone: "warning-button"
    },
    suspend: {
      title: "Suspend merchant?",
      body: "Suspended merchants cannot access merchant features.",
      options: ["Temporarily suspended during support review.", "Suspicious reward activity requires review."],
      button: "Suspend merchant",
      tone: "danger-button"
    },
    reactivate: {
      title: "Reactivate merchant?",
      body: "This returns the merchant to approved status and restores access.",
      options: ["Support review completed.", "Merchant account cleared for access."],
      button: "Reactivate merchant",
      tone: "primary-button"
    }
  }[state.modal];

  return `
    <div class="modal-backdrop">
      <form class="modal" data-action="confirm">
        <h2>${config.title}</h2>
        <p>${config.body}</p>
        <label>
          Reason / note
          <select data-note-select>
            ${config.options.map((option) => `<option>${option}</option>`).join("")}
          </select>
        </label>
        <label>
          Optional note
          <textarea data-note-extra placeholder="Add extra context for the audit log"></textarea>
        </label>
        <p class="form-error" data-error></p>
        <div class="modal-actions">
          <button type="button" class="ghost-button" data-action="close-modal">Cancel</button>
          <button class="${config.tone}" type="submit">${config.button}</button>
        </div>
      </form>
    </div>
  `;
}

function render() {
  if (!state.authenticated) {
    renderLogin();
    return;
  }
  renderDashboard();
}

function applyTransition(action, notes) {
  const application = currentApplication();
  const updated = transitionMerchant(application, action, {
    adminId: state.adminId,
    role: state.role,
    notes,
    existingApplications: state.applications
  });

  state.applications = state.applications.map((item) => (item.id === updated.id ? updated : item));
  state.selectedId = updated.id;
  state.modal = null;

  if (action === "approve") {
    state.lastApprovedId = updated.merchantId;
    window.setTimeout(() => {
      alert(`Approved. Store ID: ${updated.merchantId}`);
    }, 0);
  }
}

app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.dataset.action === "login") {
    const roleSelect = form.querySelector("[data-role-select]");
    state.role = roleSelect.value;
    state.authenticated = true;
    render();
    return;
  }

  if (form.dataset.action === "confirm") {
    const selected = form.querySelector("[data-note-select]").value;
    const extra = form.querySelector("[data-note-extra]").value.trim();
    const notes = [selected, extra].filter(Boolean).join(" ");

    try {
      applyTransition(state.modal, notes);
      render();
    } catch (error) {
      form.querySelector("[data-error]").textContent = error.message;
    }
  }
});

app.addEventListener("input", (event) => {
  if (event.target.matches("[data-search]")) {
    state.search = event.target.value;
    render();
  }
});

app.addEventListener("change", (event) => {
  if (event.target.matches("[data-filter='category']")) {
    state.filterCategory = event.target.value;
    render();
  }

  if (event.target.matches("[data-filter='sort']")) {
    state.sort = event.target.value;
    render();
  }
});

app.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) {
    return;
  }

  if (target.dataset.action === "logout") {
    state.authenticated = false;
    render();
  }

  if (target.dataset.status) {
    state.filterStatus = target.dataset.status;
    const firstMatch = filterApplications(state.applications, {
      query: state.search,
      status: state.filterStatus,
      category: state.filterCategory,
      sort: state.sort
    })[0];
    if (firstMatch) {
      state.selectedId = firstMatch.id;
    }
    render();
  }

  if (target.dataset.select) {
    state.selectedId = target.dataset.select;
    render();
  }

  if (target.dataset.modal) {
    state.modal = target.dataset.modal;
    render();
  }

  if (target.dataset.action === "close-modal") {
    state.modal = null;
    render();
  }
});

render();
