import { useCallback, useEffect, useRef, useState } from "react";

import {
  LayoutDashboard,
  Inbox,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  Eye,
  Mail,
  MessageCircle,
} from "lucide-react";

import { Actions, Controls, Analytics, Timeline } from "./Crm";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const STATUSES = ["New", "Contacted", "In Progress", "Converted", "Lost"];

import Calendar from "./Calendar";
import Website from "./Website";
import LegacyAdminDashboard from "./LegacyAdminDashboard";
function AdminDashboard({ session, onLogout, onDenied, transport, embedded=false, initialQuery }) {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(initialQuery||{ page: 1 });
  const [result, setResult] = useState({});
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const stats = result.stats || {};
  const followUpFilter = query.bucket;
  const changePage = (n) => setQuery({ ...query, page: n });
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
  const adminFetch = useCallback(
    async (url, options) => {
      const current = generation.current;
      const response = await (transport || fetch)(url, {
        ...options,
        signal: AbortSignal.timeout(20000),
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        if (current === generation.current) {
          onDenied(
            transport
              ? "Sample session expired or unavailable. Return to the directory."
              : response.status === 401
                ? "Session expired. Please sign in again."
                : "This account does not have CRM access.",
          );
        }
        throw new Error("Access denied");
      }
      return response;
    },
    [onDenied, transport],
  );

  const fetchEnquiries = useCallback(async () => {
    const current = Symbol("refresh");
    generation.current = current;
    setApi("Checking");
    (transport || fetch)(API_URL + "/api/health", {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    })
      .then(async (response) => response.ok && (await response.json()).success)
      .then((ok) => {
        if (current === generation.current)
          setApi(ok ? "Online" : "Unavailable");
      })
      .catch(() => {
        if (current === generation.current) setApi("Unavailable");
      });
    setLoading(true);
    setError("");

    try {
      const response = await adminFetch(
        `${API_URL}/api/enquiries?${new URLSearchParams(query)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load enquiries.");
      }

      if (!Array.isArray(data.enquiries)) throw new Error("Invalid response");
      if (current === generation.current) {
        setEnquiries(data.enquiries);
        setResult(data);
        if (query.page > 1 && !data.enquiries.length)
          setQuery({ ...query, page: Math.max(1, Math.ceil(data.count / 20)) });
      }
    } catch {
      if (current === generation.current)
        setError(
          query.from && query.to && query.from > query.to
            ? "Start date must be on or before the end date."
            : "Unable to load enquiries. Check your connection.",
        );
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [session.access_token, adminFetch, query, transport]);

  const updateStatus = async (enquiryId, newStatus) => {
    if (!window.confirm("Change status to " + newStatus + "?")) return;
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
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update status.");
      }

      setNotice("Status updated.");
      fetchEnquiries();
      // Update dashboard data immediately
      setEnquiries((previous) =>
        previous.map((item) =>
          item.id === enquiryId
            ? { ...item, status: data.enquiry.status }
            : item,
        ),
      );

      // Update open enquiry details if applicable
      setSelectedEnquiry((previous) =>
        previous?.id === enquiryId
          ? { ...previous, status: data.enquiry.status }
          : previous,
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
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load status history.");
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
        },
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
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save note");
      }

      if (detailsRequestRef.current !== requestId) return;
      setNotice("Note saved.");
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

  const loadEvents = useCallback(
    async (id) => {
      const res = await adminFetch(
        API_URL + "/api/enquiries/" + id + "/events",
        { headers: { Authorization: "Bearer " + session.access_token } },
      );
      if (!res.ok) throw Error();
      return res.json();
    },
    [session.access_token, adminFetch],
  );
  async function save(path, body, confirmation) {
    if (confirmation && !window.confirm(confirmation)) return;
    const current = detailsRequestRef.current;
    setSavingFollowUp(true);
    try {
      const res = await adminFetch(
        API_URL + "/api/enquiries/" + selectedEnquiry.id + "/" + path,
        {
          method: "PATCH",
          headers: {
            Authorization: "Bearer " + session.access_token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        },
      );
      const data = await res.json();
      if (!res.ok) throw Error();
      if (current === detailsRequestRef.current) {
        setSelectedEnquiry({
          ...data.enquiry,
          owner:
            result.staff.find((s) => s.user_id === data.enquiry.assigned_to)
              ?.email ||
            (data.enquiry.assigned_to ? "Inactive owner" : "Unassigned"),
        });
        setVersion((v) => v + 1);
        setNotice(
          path === "assignment" ? "Owner updated." : "Follow-up updated.",
        );
      }
      fetchEnquiries();
    } catch {
      window.alert("Could not save. Check the values and refresh the lead.");
    } finally {
      if (current === detailsRequestRef.current) setSavingFollowUp(false);
    }
  }
  async function download() {
    try {
      const res = await adminFetch(
        API_URL +
          "/api/enquiries?" +
          new URLSearchParams({ ...query, export: "csv" }),
        { headers: { Authorization: "Bearer " + session.access_token } },
      );
      if (!res.ok) throw Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await res.blob());
      link.download = "leads.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch {
      window.alert("Export failed. Please retry.");
    }
  }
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
    setNotice("");
    if (!result.admin) return;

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
    setQuery({
      page: 1,
      bucket: filter === followUpFilter ? "" : filter,
      sort: "follow_up_at",
      direction: "asc",
    });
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
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
      if (active && !query.search) fetchEnquiries();
    });

    const timer = query.search ? setTimeout(fetchEnquiries, 300) : null;
    return () => {
      clearTimeout(timer);
      active = false;
      generation.current = null;
    };
  }, [fetchEnquiries, query.search]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // The original admin API returns enquiries without role or CRM metadata.
  if (!transport && result.enquiries && result.admin === undefined) {
    return <LegacyAdminDashboard {...{ session, onLogout, onDenied }} />;
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-header" ref={headerRef} hidden={embedded} style={embedded?{display:"none"}:undefined}>
        <div>
          <h1>ADSolutions</h1>
          <p>{transport ? "Sample CRM" : "Enquiry Management Portal"}</p>
        </div>

        <div className="admin-user">
          <span>{session.user.email}</span>
          <button onClick={onLogout} className="admin-logout">
            <LogOut size={17} />
            {transport ? "Exit preview" : "Logout"}
          </button>
        </div>
      </header>

      <main className="admin-main" ref={mainRef}>
        <div className="admin-page-heading">
          <div>
            <h2>
              <LayoutDashboard size={25} />
              Lead overview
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

        <section
          className="admin-health"
          aria-label="Service health"
          aria-live="polite"
        >
          <span>
            API <b>{api}</b>
          </span>
          <span>
            {transport ? "Sample read" : "Database read"}{" "}
            <b>{loading ? "Checking" : error ? "Unconfirmed" : "Successful"}</b>
          </span>
          <span>
            Analytics{" "}
            <b>{error ? "Unavailable" : loading ? "Checking" : "Connected"}</b>
          </span>
          {!loading && !error && (
            <>
              <span>
                Last 7 days{" "}
                <b>
                  {stats.recent} {stats.recent === 1 ? "enquiry" : "enquiries"}
                </b>
              </span>
              <span>
                Pending follow-ups{" "}
                <b>
                  {(stats.Today || 0) +
                    (stats.Overdue || 0) +
                    (stats.Upcoming || 0)}
                </b>
              </span>
              <span>
                Contacted or in progress{" "}
                <b>{(stats.Contacted || 0) + (stats["In Progress"] || 0)}</b>
              </span>
            </>
          )}
        </section>
        <div className="crm">
          <nav aria-label="Portal">
            <button
              aria-pressed={
                !query.calendar && !query.analytics && !query.website
              }
              onClick={() => setQuery({ page: 1 })}
            >
              Pipeline
            </button>
            <button
              aria-pressed={!!query.calendar}
              onClick={() => setQuery({ calendar: 1 })}
            >
              Calendar
            </button>
            {!transport && result.admin && (
              <button
                aria-pressed={!!query.website}
                onClick={() => setQuery({ website: 1, page: 1 })}
              >
                Website analytics
              </button>
            )}
            {!transport && <a href="/workspace">Sample workspace</a>}
            <a href="/academy">Academy</a>
          </nav>
        </div>
        {query.website && result.admin ? (
          <Website embedded />
        ) : query.calendar ? (
          <section className="admin-enquiries">
            {error ? (
              <p role="alert">{error}</p>
            ) : (
              <>
                {loading && (
                  <div className="admin-placeholder" role="status">
                    Loading calendar…
                  </div>
                )}
                <div hidden={loading}>
                  <Calendar
                    leads={enquiries}
                    open={openEnquiryDetails}
                    staff={result.staff || []}
                  />
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            {!query.analytics && !loading && !error && (
              <section className="admin-stats">
                <div className="admin-stat-card">
                  <Inbox />
                  <span>Total Enquiries</span>
                  <strong>{stats.total}</strong>
                </div>

                <div className="admin-stat-card">
                  <Clock />
                  <span>New Enquiries</span>
                  <strong>{stats.New || 0}</strong>
                </div>

                <div className="admin-stat-card">
                  <LayoutDashboard />
                  <span>In Progress</span>
                  <strong>{stats["In Progress"] || 0}</strong>
                </div>

                <div className="admin-stat-card">
                  <CheckCircle />
                  <span>Converted</span>
                  <strong>{stats.Converted || 0}</strong>
                </div>

                <div className="admin-stat-card">
                  <XCircle />
                  <span>Lost</span>
                  <strong>{stats.Lost || 0}</strong>
                </div>

                <div
                  className={`admin-stat-card followup-today ${
                    followUpFilter === "Today" ? "active-followup-card" : ""
                  }`}
                  onClick={() => toggleFollowUpFilter("Today")}
                  onKeyDown={(event) =>
                    handleFollowUpCardKeyDown(event, "Today")
                  }
                  role="button"
                  tabIndex={0}
                  aria-label={`Today's follow-ups: ${stats.Today || 0}. ${followUpFilter === "Today" ? "Filter active" : "Activate filter"}.`}
                  aria-pressed={followUpFilter === "Today"}
                >
                  <Clock />
                  <span>Today's Follow-ups</span>
                  <strong>{stats.Today || 0}</strong>
                </div>

                <div
                  className={`admin-stat-card followup-upcoming ${
                    followUpFilter === "Upcoming" ? "active-followup-card" : ""
                  }`}
                  onClick={() => toggleFollowUpFilter("Upcoming")}
                  onKeyDown={(event) =>
                    handleFollowUpCardKeyDown(event, "Upcoming")
                  }
                  role="button"
                  tabIndex={0}
                  aria-label={`Upcoming follow-ups: ${stats.Upcoming || 0}. ${followUpFilter === "Upcoming" ? "Filter active" : "Activate filter"}.`}
                  aria-pressed={followUpFilter === "Upcoming"}
                >
                  <Clock />
                  <span>Upcoming Follow-ups</span>
                  <strong>{stats.Upcoming || 0}</strong>
                </div>

                <div
                  className={`admin-stat-card followup-overdue ${
                    followUpFilter === "Overdue" ? "active-followup-card" : ""
                  }`}
                  onClick={() => toggleFollowUpFilter("Overdue")}
                  onKeyDown={(event) =>
                    handleFollowUpCardKeyDown(event, "Overdue")
                  }
                  role="button"
                  tabIndex={0}
                  aria-label={`Overdue follow-ups: ${stats.Overdue || 0}. ${followUpFilter === "Overdue" ? "Filter active" : "Activate filter"}.`}
                  aria-pressed={followUpFilter === "Overdue"}
                >
                  <Clock />
                  <span>Overdue Follow-ups</span>
                  <strong>{stats.Overdue || 0}</strong>
                </div>

                <button
                  className="admin-stat-card"
                  aria-pressed={query.bucket === "Completed"}
                  onClick={() => toggleFollowUpFilter("Completed")}
                >
                  <CheckCircle />
                  <span>Completed follow-ups</span>
                  <strong>{stats.Completed || 0}</strong>
                </button>
              </section>
            )}
            <section className="admin-enquiries">
              <div className="admin-enquiries-heading">
                <div>
                  <h2>Customer Enquiries</h2>
                  <p>
                    Follow-ups use India time. Today shows remaining
                    appointments. Past due appointments appear under Overdue.
                  </p>
                </div>
              </div>

              <Controls
                query={query}
                setQuery={setQuery}
                result={result}
                statuses={STATUSES}
                download={download}
              />
              {notice && <p role="status">{notice}</p>}
              {!query.analytics && result.admin && (
                <p className="crm-counts">
                  {result.owners
                    ?.map((o) => o.label + " · " + o.total)
                    .join("   |   ")}
                </p>
              )}
              {loading ? (
                <div role="status" className="admin-message">
                  Loading enquiries...
                  <div className="admin-placeholder" />
                </div>
              ) : error ? (
                <div role="alert" className="admin-error">
                  {error}
                  <button onClick={fetchEnquiries}>Try Again</button>
                </div>
              ) : query.analytics ? (
                result.analytics ? (
                  <Analytics query={query} data={result.analytics} />
                ) : (
                  <div role="status" className="admin-placeholder" />
                )
              ) : enquiries.length === 0 ? (
                <p className="admin-message">No enquiries found.</p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Company</th>
                        <th>Service</th>
                        <th>Owner</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Follow-up</th>
                        <th>Details</th>
                      </tr>
                    </thead>

                    <tbody>
                      {enquiries.map((item) => (
                        <tr key={item.id}>
                          <td data-label="Customer">
                            <strong>{item.full_name}</strong>
                            <small>{item.email}</small>
                          </td>

                          <td data-label="Company">
                            {item.company_name || "—"}
                          </td>
                          <td data-label="Service">{item.service}</td>
                          <td data-label="Owner">{item.owner}</td>
                          <td data-label="Submitted">
                            {formatDate(item.created_at)}
                          </td>

                          <td data-label="Status">
                            <select
                              aria-label={"Status for " + item.full_name}
                              className={`admin-status status-${(
                                item.status || "new"
                              )
                                .toLowerCase()
                                .replace(/\s+/g, "-")}`}
                              value={item.status || "New"}
                              disabled={!result.admin || updatingId !== null}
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

                            {updatingId === item.id && <small>Saving...</small>}
                          </td>

                          <td data-label="Follow-up">
                            <span
                              className={
                                "followup-status followup-" +
                                item.bucket.toLowerCase()
                              }
                            >
                              {item.bucket}
                            </span>
                            <small>
                              {item.follow_up_at
                                ? new Date(item.follow_up_at).toLocaleString(
                                    "en-IN",
                                    { timeZone: "Asia/Kolkata" },
                                  ) + " IST"
                                : item.follow_up_date}
                            </small>
                          </td>

                          <td data-label="Details">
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

              {!query.analytics && !loading && !error && (
                <div className="crm">
                  <nav>
                    <button
                      disabled={query.page === 1}
                      onClick={() => changePage(query.page - 1)}
                    >
                      Previous
                    </button>
                    Page {query.page} · {result.count} matching leads
                    <button
                      disabled={query.page * 20 >= result.count}
                      onClick={() => changePage(query.page + 1)}
                    >
                      Next
                    </button>
                  </nav>
                </div>
              )}
            </section>
          </>
        )}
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
              <button
                onClick={closeEnquiryDetails}
                aria-label="Close enquiry details"
              >
                ×
              </button>
            </div>

            <div className="admin-detail-list">
              <p>
                <strong>Customer:</strong> {selectedEnquiry.full_name}
              </p>
              <p>
                <strong>Email:</strong> {selectedEnquiry.email}
              </p>
              <p>
                <strong>Company:</strong> {selectedEnquiry.company_name || "—"}
              </p>
              <p>
                <strong>Phone:</strong> {selectedEnquiry.phone || "—"}
              </p>

              {!transport && (
                <div className="admin-contact-actions">
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                      selectedEnquiry.email,
                    )}&su=${encodeURIComponent(
                      "Regarding your enquiry - AD MIS Solutions",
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
              )}

              <p>
                <strong>Service:</strong> {selectedEnquiry.service}
              </p>
              <p>
                <strong>Budget:</strong> {selectedEnquiry.budget || "—"}
              </p>
              <p>
                <strong>Status:</strong> {selectedEnquiry.status || "New"}
              </p>
              {transport && !embedded &&
                result.admin &&
                selectedEnquiry.status === "Converted" && (
                  <div className="crm">
                    <nav>
                      <a
                        href={
                          "/workspace?lead=" + selectedEnquiry.id + "#projects"
                        }
                      >
                        Create client project for {selectedEnquiry.full_name}
                      </a>
                    </nav>
                  </div>
                )}
              <p>
                <strong>Project Details:</strong>
                <br />
                {selectedEnquiry.project_details}
              </p>
              <p>
                <strong>Submitted:</strong>{" "}
                {formatDate(selectedEnquiry.created_at)}
              </p>
            </div>

            <p>Owner · {selectedEnquiry.owner}</p>
            <p>
              {selectedEnquiry.follow_up_status ||
                (selectedEnquiry.follow_up_date
                  ? "Scheduled"
                  : "No follow-up")}{" "}
              · {selectedEnquiry.follow_up_purpose}{" "}
              {selectedEnquiry.follow_up_at
                ? new Date(selectedEnquiry.follow_up_at).toLocaleString(
                    "en-IN",
                    { timeZone: "Asia/Kolkata" },
                  ) + " IST"
                : selectedEnquiry.follow_up_date}
            </p>
            {result.teamActions && <><p role="status">{notice}</p><Actions key={version} team lead={selectedEnquiry} staff={result.staff} busy={savingFollowUp} save={save}/></>}
            {result.admin && (
              <>
                {notice && <p role="status">{notice}</p>}
                <Actions
                  key={version}
                  lead={selectedEnquiry}
                  staff={result.staff}
                  busy={savingFollowUp}
                  save={save}
                />
                <Timeline
                  lead={selectedEnquiry}
                  history={statusHistory}
                  notes={enquiryNotes}
                  load={loadEvents}
                  version={version}
                  staff={result.staff}
                />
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
                              {history.old_status || "New"} →{" "}
                              {history.new_status}
                            </strong>

                            <p>
                              Changed by: {history.changed_by_email || "Admin"}
                            </p>

                            <small>
                              {new Date(history.changed_at).toLocaleString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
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
                              {new Date(note.created_at).toLocaleString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </small>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
            <button className="admin-modal-close" onClick={closeEnquiryDetails}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
