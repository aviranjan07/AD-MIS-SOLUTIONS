import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  LayoutDashboard,
  Inbox,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  RefreshCw,
  LogOut,
  Eye,
  Mail,
  MessageCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const STATUSES = [
  "New",
  "Contacted",
  "In Progress",
  "Converted",
  "Lost",
];

function AdminDashboard({ session, onLogout, onDenied }) {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [followUpFilter, setFollowUpFilter] = useState("All");
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const isModalOpen = Boolean(selectedEnquiry);
  const [statusHistory, setStatusHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [enquiryNotes, setEnquiryNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [newNote, setNewNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const detailsRequestRef = useRef(0);
  const modalRef = useRef(null);
  const modalTriggerRef = useRef(null);
  const modalWasOpenRef = useRef(false);
  const headerRef = useRef(null);
  const mainRef = useRef(null);

  const [api, setApi] = useState("Checking");
  const generation = useRef(0);
  const adminFetch = useCallback(async (url, options) => {
    const current = generation.current;
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000), cache: "no-store" });
    if (response.status === 401 || response.status === 403) {
      if (current === generation.current) {
        onDenied(response.status === 401 ? "Session expired. Please sign in again." : "This account does not have admin access.");
      }
      throw new Error("Access denied");
    }
    return response;
  }, [onDenied]);

  const fetchEnquiries = useCallback(async () => {
    const current = Symbol("refresh");
    generation.current = current;
    setApi("Checking");
    fetch(API_URL + "/api/health", { signal: AbortSignal.timeout(10000), cache: "no-store" })
      .then(async response => response.ok && (await response.json()).success)
      .then(ok => { if (current === generation.current) setApi(ok ? "Online" : "Unavailable"); })
      .catch(() => { if (current === generation.current) setApi("Unavailable"); });
    setLoading(true);
    setError("");

    try {
      const response = await adminFetch(`${API_URL}/api/enquiries`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load enquiries.");
      }

      if (!Array.isArray(data.enquiries)) throw new Error("Invalid response");
      if (current === generation.current) setEnquiries(data.enquiries);
    } catch {
      if (current === generation.current) setError("Unable to load enquiries. Check your connection.");
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [session.access_token, adminFetch]);


const updateStatus = async (enquiryId, newStatus) => {
  setUpdatingId(enquiryId);

  try {
    const response = await adminFetch(
      `${API_URL}/api/enquiries/${enquiryId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to update status.");
    }

    // Update dashboard data immediately
    setEnquiries((previous) =>
      previous.map((item) =>
        item.id === enquiryId
          ? { ...item, status: data.enquiry.status }
          : item
      )
    );

    // Update open enquiry details if applicable
    setSelectedEnquiry((previous) =>
      previous?.id === enquiryId
        ? { ...previous, status: data.enquiry.status }
        : previous
    );

  } catch {
    window.alert("Status update failed.");
  } finally {
    setUpdatingId(null);
  }
};


const fetchStatusHistory = async (enquiryId, requestId) => {
  try {
    const response = await adminFetch(
      `${API_URL}/api/enquiries/${enquiryId}/history`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to load status history."
      );
    }

    if (detailsRequestRef.current === requestId) {
      setStatusHistory(data.history || []);
      setHistoryError("");
    }

  } catch {
    if (detailsRequestRef.current === requestId) {
      setHistoryError("Unable to load history.");
    }
  } finally {
    if (detailsRequestRef.current === requestId) {
      setHistoryLoading(false);
    }
  }
};

const fetchEnquiryNotes = async (enquiryId, requestId) => {
  try {
    if (detailsRequestRef.current !== requestId) return;
    setNotesLoading(true);
    setNotesError("");

    const response = await adminFetch(
      `${API_URL}/api/enquiries/${enquiryId}/notes`,
      {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to fetch notes");
    }

    if (detailsRequestRef.current === requestId) {
      setEnquiryNotes(data.notes || []);
      setNotesError("");
    }
  } catch {
    if (detailsRequestRef.current === requestId) {
      setNotesError("Unable to load internal notes.");
    }
  } finally {
    if (detailsRequestRef.current === requestId) {
      setNotesLoading(false);
    }
  }
};

const saveEnquiryNote = async () => {
  if (!newNote.trim() || !selectedEnquiry) return;
  const enquiryId = selectedEnquiry.id;
  const requestId = detailsRequestRef.current;

  try {
    setSavingNote(true);

    const response = await adminFetch(
      `${API_URL}/api/enquiries/${enquiryId}/notes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          note: newNote.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to save note");
    }

    if (detailsRequestRef.current !== requestId) return;
    setNewNote("");
    await fetchEnquiryNotes(enquiryId, requestId);

  } catch {
    if (detailsRequestRef.current === requestId) {
      alert("Unable to save note.");
    }
  } finally {
    if (detailsRequestRef.current === requestId) {
      setSavingNote(false);
    }
  }
};

const saveFollowUpDate = async () => {
  if (!selectedEnquiry) return;
  const enquiryId = selectedEnquiry.id;
  const requestId = detailsRequestRef.current;

  try {
    setSavingFollowUp(true);

    const response = await adminFetch(
      `${API_URL}/api/enquiries/${enquiryId}/follow-up`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          follow_up_date: followUpDate || null,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to update follow-up date.");
    }

    // Update dashboard enquiry data
    if (detailsRequestRef.current !== requestId) return;

    setEnquiries((previous) =>
      previous.map((item) =>
        item.id === enquiryId
          ? { ...item, follow_up_date: data.enquiry.follow_up_date }
          : item
      )
    );

    // Update currently open enquiry
    setSelectedEnquiry((previous) =>
      previous?.id === enquiryId
        ? { ...previous, follow_up_date: data.enquiry.follow_up_date }
        : previous
    );

    alert("Follow-up date saved successfully!");
  } catch {
    if (detailsRequestRef.current === requestId) {
      alert("Unable to save follow-up date.");
    }
  } finally {
    if (detailsRequestRef.current === requestId) {
      setSavingFollowUp(false);
    }
  }
};

const openEnquiryDetails = (item, triggerElement) => {
  modalTriggerRef.current = triggerElement;
  const requestId = ++detailsRequestRef.current;
  setSelectedEnquiry(item);
  setNewNote("");
  setStatusHistory([]);
  setHistoryError("");
  setHistoryLoading(true);
  setEnquiryNotes([]);
  setNotesError("");
  setNotesLoading(true);
  setSavingNote(false);
  setSavingFollowUp(false);
  setFollowUpDate(item.follow_up_date || "");

  fetchStatusHistory(item.id, requestId);
  fetchEnquiryNotes(item.id, requestId);
};

const closeEnquiryDetails = () => {
  detailsRequestRef.current += 1;
  setSelectedEnquiry(null);
  setHistoryLoading(false);
  setNotesLoading(false);
  setSavingNote(false);
  setSavingFollowUp(false);
};

const toggleFollowUpFilter = (filter) => {
  setStatusFilter("All");
  setFollowUpFilter((current) => (current === filter ? "All" : filter));
};

const handleFollowUpCardKeyDown = (event, filter) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (event.repeat) return;
    toggleFollowUpFilter(filter);
  }
};

useEffect(() => {
  if (isModalOpen) {
    const headerElement = headerRef.current;
    const mainElement = mainRef.current;
    const modalElement = modalRef.current;

    modalWasOpenRef.current = true;
    headerElement?.setAttribute("inert", "");
    mainElement?.setAttribute("inert", "");
    modalElement?.focus();

    const handleModalKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeEnquiryDetails();
        return;
      }

      if (event.key !== "Tab" || !modalElement) return;

      const focusableElements = modalElement.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!firstElement || !lastElement) {
        event.preventDefault();
        modalElement.focus();
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleModalKeyDown);
    return () => {
      document.removeEventListener("keydown", handleModalKeyDown);
      headerElement?.removeAttribute("inert");
      mainElement?.removeAttribute("inert");
    };
  }

  if (modalWasOpenRef.current) {
    modalWasOpenRef.current = false;
    modalTriggerRef.current?.focus();
  }
}, [isModalOpen]);


  useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      if (active) fetchEnquiries();
    });

    return () => {
      active = false;
      generation.current = null;
    };
  }, [fetchEnquiries]);


const stats = useMemo(() => {
  // Get today's date in local YYYY-MM-DD format
  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const pendingFollowUps = enquiries.filter(
    (item) =>
      item.status !== "Converted" &&
      item.status !== "Lost" &&
      item.follow_up_date
  );

  return {
    recent: enquiries.filter(item => now - Date.parse(item.created_at) <= 7 * 86400000 && Date.parse(item.created_at) <= now).length,
    active: enquiries.filter(item => ["Contacted", "In Progress"].includes(item.status)).length,
    pending: pendingFollowUps.length,
    total: enquiries.length,

    new: enquiries.filter((item) => item.status === "New").length,

    inProgress: enquiries.filter(
      (item) => item.status === "In Progress"
    ).length,

    converted: enquiries.filter(
      (item) => item.status === "Converted"
    ).length,

    lost: enquiries.filter(
      (item) => item.status === "Lost"
    ).length,

    todayFollowUps: pendingFollowUps.filter(
      (item) => item.follow_up_date === today
    ).length,

    upcomingFollowUps: pendingFollowUps.filter(
      (item) => item.follow_up_date > today
    ).length,

    overdueFollowUps: pendingFollowUps.filter(
      (item) => item.follow_up_date < today
    ).length,
  };
}, [enquiries]);



const filteredEnquiries = useMemo(() => {
  const now = new Date();

  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return enquiries.filter((item) => {
    const term = search.toLowerCase();

    const matchesSearch = [
      item.full_name,
      item.email,
      item.company_name,
      item.phone,
      item.service,
    ].some((value) =>
      String(value || "").toLowerCase().includes(term)
    );

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    const isPending =
      item.status !== "Converted" && item.status !== "Lost";

    let matchesFollowUp = true;

    if (followUpFilter === "Today") {
      matchesFollowUp =
        isPending && item.follow_up_date === today;
    } else if (followUpFilter === "Upcoming") {
      matchesFollowUp =
        isPending && item.follow_up_date > today;
    } else if (followUpFilter === "Overdue") {
      matchesFollowUp =
        isPending &&
        item.follow_up_date &&
        item.follow_up_date < today;
    }

    return matchesSearch && matchesStatus && matchesFollowUp;
  });
}, [enquiries, search, statusFilter, followUpFilter]);


  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };


const getFollowUpStatus = (item) => {
  if (item.status === "Converted" || item.status === "Lost") {
    return {
      label: "Completed",
      className: "completed",
    };
  }

  if (!item.follow_up_date) {
    return {
      label: "Not Scheduled",
      className: "not-scheduled",
    };
  }

  const now = new Date();

  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  if (item.follow_up_date < today) {
    return {
      label: "Overdue",
      className: "overdue",
    };
  }

  if (item.follow_up_date === today) {
    return {
      label: "Due Today",
      className: "due-today",
    };
  }

  return {
    label: "Upcoming",
    className: "upcoming",
  };
};


  return (
    <div className="admin-dashboard">

      <header className="admin-header" ref={headerRef}>
        <div>
          <h1>AD MIS Solutions</h1>
          <p>Enquiry Management Portal</p>
        </div>

        <div className="admin-user">
          <span>{session.user.email}</span>
          <button onClick={onLogout} className="admin-logout">
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="admin-main" ref={mainRef}>

        <div className="admin-page-heading">
          <div>
            <h2>
              <LayoutDashboard size={25} />
              Dashboard Overview
            </h2>
            <p>Manage and track your customer enquiries.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchEnquiries}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <section className="admin-health" aria-label="Service health" aria-live="polite">
          <span>API <b>{api}</b></span>
          <span>Database read <b>{loading ? "Checking" : error ? "Unconfirmed" : "Successful"}</b></span>
          <span>Analytics <b>Not integrated</b></span>
          {!loading && !error && <>
            <span>Last 7 days <b>{stats.recent} {stats.recent === 1 ? "enquiry" : "enquiries"}</b></span>
            <span>Pending follow-ups <b>{stats.pending}</b></span>
            <span>Contacted or in progress <b>{stats.active}</b></span>
          </>}
        </section>
        {!loading && !error && <section className="admin-stats">

          <div className="admin-stat-card">
            <Inbox />
            <span>Total Enquiries</span>
            <strong>{stats.total}</strong>
          </div>

          <div className="admin-stat-card">
            <Clock />
            <span>New Enquiries</span>
            <strong>{stats.new}</strong>
          </div>

          <div className="admin-stat-card">
            <LayoutDashboard />
            <span>In Progress</span>
            <strong>{stats.inProgress}</strong>
          </div>

          <div className="admin-stat-card">
            <CheckCircle />
            <span>Converted</span>
            <strong>{stats.converted}</strong>
          </div>

          <div className="admin-stat-card">
            <XCircle />
            <span>Lost</span>
            <strong>{stats.lost}</strong>
          </div>


<div
  className={`admin-stat-card followup-today ${
    followUpFilter === "Today" ? "active-followup-card" : ""
  }`}
  onClick={() => toggleFollowUpFilter("Today")}
  onKeyDown={(event) => handleFollowUpCardKeyDown(event, "Today")}
  role="button"
  tabIndex={0}
  aria-label={`Today's follow-ups: ${stats.todayFollowUps}. ${followUpFilter === "Today" ? "Filter active" : "Activate filter"}.`}
  aria-pressed={followUpFilter === "Today"}
>
  <Clock />
  <span>Today's Follow-ups</span>
  <strong>{stats.todayFollowUps}</strong>
</div>

<div
  className={`admin-stat-card followup-upcoming ${
    followUpFilter === "Upcoming" ? "active-followup-card" : ""
  }`}
  onClick={() => toggleFollowUpFilter("Upcoming")}
  onKeyDown={(event) => handleFollowUpCardKeyDown(event, "Upcoming")}
  role="button"
  tabIndex={0}
  aria-label={`Upcoming follow-ups: ${stats.upcomingFollowUps}. ${followUpFilter === "Upcoming" ? "Filter active" : "Activate filter"}.`}
  aria-pressed={followUpFilter === "Upcoming"}
>
  <Clock />
  <span>Upcoming Follow-ups</span>
  <strong>{stats.upcomingFollowUps}</strong>
</div>

<div
  className={`admin-stat-card followup-overdue ${
    followUpFilter === "Overdue" ? "active-followup-card" : ""
  }`}
  onClick={() => toggleFollowUpFilter("Overdue")}
  onKeyDown={(event) => handleFollowUpCardKeyDown(event, "Overdue")}
  role="button"
  tabIndex={0}
  aria-label={`Overdue follow-ups: ${stats.overdueFollowUps}. ${followUpFilter === "Overdue" ? "Filter active" : "Activate filter"}.`}
  aria-pressed={followUpFilter === "Overdue"}
>
  <Clock />
  <span>Overdue Follow-ups</span>
  <strong>{stats.overdueFollowUps}</strong>
</div>


        </section>}

        <section className="admin-enquiries">

          <div className="admin-enquiries-heading">
            <div>
              <h2>Customer Enquiries</h2>
              <p>View and manage submitted enquiries.</p>
            </div>
          </div>

          <div className="admin-filters">

            <div className="admin-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search name, email, company or service..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>

              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

          </div>

          {loading ? (
            <div role="status" className="admin-message">Loading enquiries...<div className="admin-placeholder" /></div>
          ) : error ? (
            <div role="alert" className="admin-error">
              {error}
              <button onClick={fetchEnquiries}>Try Again</button>
            </div>
          ) : filteredEnquiries.length === 0 ? (
            <p className="admin-message">
              No enquiries found.
            </p>
          ) : (

            <div className="admin-table-wrapper">
              <table className="admin-table">

                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Company</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Follow-up</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEnquiries.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.full_name}</strong>
                        <small>{item.email}</small>
                      </td>

                      <td>{item.company_name || "—"}</td>
                      <td>{item.service}</td>
                      <td>{formatDate(item.created_at)}</td>


<td>
  <select
    className={`admin-status status-${(
      item.status || "new"
    ).toLowerCase().replace(/\s+/g, "-")}`}
    value={item.status || "New"}
    disabled={updatingId === item.id}
    onChange={(e) =>
      updateStatus(item.id, e.target.value)
    }
  >
    {STATUSES.map((status) => (
      <option key={status} value={status}>
        {status}
      </option>
    ))}
  </select>

  {updatingId === item.id && (
    <small>Saving...</small>
  )}
</td>

<td>
  {(() => {
    const followUp = getFollowUpStatus(item);

    return (
      <span
        className={`followup-status followup-${followUp.className}`}
      >
        {followUp.label}
      </span>
    );
  })()}
</td>

                      <td>
                        <button
                          className="admin-view-button"
                          onClick={(event) =>
                            openEnquiryDetails(item, event.currentTarget)
                          }
                          aria-label={`View details for ${item.full_name}`}
                        >
                          <Eye size={16} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

          )}

          <p className="admin-result-count">
            Showing {filteredEnquiries.length} of {enquiries.length} {enquiries.length === 1 ? "enquiry" : "enquiries"}
          </p>

        </section>

      </main>

      {selectedEnquiry && (
        <div className="admin-modal-overlay">
          <div
            className="admin-modal"
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-modal-title"
            tabIndex={-1}
          >

            <div className="admin-modal-heading">
              <h2 id="admin-modal-title">Enquiry Details</h2>
              <button onClick={closeEnquiryDetails} aria-label="Close enquiry details">
                ×
              </button>
            </div>

            <div className="admin-detail-list">
              <p><strong>Customer:</strong> {selectedEnquiry.full_name}</p>
              <p><strong>Email:</strong> {selectedEnquiry.email}</p>
              <p><strong>Company:</strong> {selectedEnquiry.company_name || "—"}</p>
              <p><strong>Phone:</strong> {selectedEnquiry.phone || "—"}</p>

              <div className="admin-contact-actions">
<a
  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    selectedEnquiry.email
  )}&su=${encodeURIComponent(
    "Regarding your enquiry - AD MIS Solutions"
  )}`}
  target="_blank"
  rel="noopener noreferrer"
  className="admin-contact-button email-button"
>
  <Mail size={18} />
  Send Email
</a>

  {selectedEnquiry.phone && (
    <a
      href={`https://wa.me/${selectedEnquiry.phone.replace(/\D/g, "")}`}
      target="_blank"
      rel="noopener noreferrer"
      className="admin-contact-whatsapp"
    >
      <MessageCircle size={17} />
      WhatsApp
    </a>
  )}
</div>

              <p><strong>Service:</strong> {selectedEnquiry.service}</p>
              <p><strong>Budget:</strong> {selectedEnquiry.budget || "—"}</p>
              <p><strong>Status:</strong> {selectedEnquiry.status || "New"}</p>
              <p>
                <strong>Project Details:</strong>
                <br />
                {selectedEnquiry.project_details}
              </p>
              <p><strong>Submitted:</strong> {formatDate(selectedEnquiry.created_at)}</p>
            </div>


<div className="admin-history-section">
  <h3>Status History</h3>

  {historyLoading ? (
    <p>Loading status history...</p>
  ) : historyError ? (
    <p role="alert">{historyError}</p>
  ) : statusHistory.length === 0 ? (
    <p>No status changes recorded yet.</p>
  ) : (
    <div className="admin-history-timeline">
      {statusHistory.map((history) => (
        <div className="admin-history-item" key={history.id}>
          <div className="admin-history-dot"></div>

          <div className="admin-history-content">
            <strong>
              {history.old_status || "New"} → {history.new_status}
            </strong>

            <p>
              Changed by: {history.changed_by_email || "Admin"}
            </p>

            <small>
              {new Date(history.changed_at).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
          </div>
        </div>
      ))}
    </div>
  )}
</div>

<div className="admin-notes-section">
  <h3>Internal Notes</h3>

  <textarea
    className="admin-notes-input"
    placeholder="Write an internal note about this enquiry..."
    value={newNote}
    onChange={(e) => setNewNote(e.target.value)}
    maxLength={2000}
    rows={4}
  />

  <div className="admin-notes-actions">
    <small>{newNote.length}/2000 characters</small>

    <button
      className="admin-save-note"
      onClick={saveEnquiryNote}
      disabled={!newNote.trim() || savingNote}
    >
      {savingNote ? "Saving..." : "Save Note"}
    </button>
  </div>

  <div className="admin-notes-list">
    {notesLoading ? (
      <p>Loading notes...</p>
    ) : notesError ? (
      <p role="alert">{notesError}</p>
    ) : enquiryNotes.length === 0 ? (
      <p>No internal notes yet.</p>
    ) : (
      enquiryNotes.map((note) => (
        <div className="admin-note-card" key={note.id}>
          <p>{note.note}</p>

          <div className="admin-note-meta">
            <span>{note.created_by_email || "Admin"}</span>

            <small>
              {new Date(note.created_at).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
          </div>
        </div>
      ))
    )}
  </div>
</div>


<div className="admin-followup-section">
  <h3>Follow-up Management</h3>

  <label htmlFor="follow-up-date">
    Select Follow-up Date
  </label>

  <input
    id="follow-up-date"
    type="date"
    value={followUpDate}
    onChange={(e) => setFollowUpDate(e.target.value)}
  />

  <button
    className="admin-save-followup"
    onClick={saveFollowUpDate}
    disabled={savingFollowUp}
  >
    {savingFollowUp ? "Saving..." : "Save Follow-up Date"}
  </button>

  {selectedEnquiry.follow_up_date && (
    <p className="admin-followup-current">
      Current Follow-up: {formatDate(selectedEnquiry.follow_up_date)}
    </p>
  )}
</div>


            <button
              className="admin-modal-close"
              onClick={closeEnquiryDetails}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default AdminDashboard;
