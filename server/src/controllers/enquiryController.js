
const supabase = require("../config/supabase");
const { logServerError } = require("../utils/errorLogger");

// Allowed enquiry statuses
const ALLOWED_STATUSES = [
  "New",
  "Contacted",
  "In Progress",
  "Converted",
  "Lost",
];

// POST /api/enquiries
// Public: Customer submits enquiry
const createEnquiry = async (req, res) => {
  try {
    const {
      full_name,
      email,
      company_name,
      phone,
      service,
      project_details,
      budget,
    } = req.body || {};

    // Validate field types before calling string methods.
    if (
      typeof full_name !== "string" ||
      typeof email !== "string" ||
      typeof service !== "string" ||
      typeof project_details !== "string" ||
      (company_name != null && typeof company_name !== "string") ||
      (phone != null && typeof phone !== "string") ||
      (budget != null && typeof budget !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid field type. Please submit text values for all fields.",
      });
    }

    // Required field validation
    if (
      !full_name.trim() ||
      !email.trim() ||
      !service.trim() ||
      !project_details.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // Input length validation
    if (
      full_name.trim().length > 100 ||
      email.trim().length > 254 ||
      service.trim().length > 100 ||
      project_details.trim().length > 5000 ||
      (company_name && company_name.trim().length > 150) ||
      (phone && phone.trim().length > 30) ||
      (budget && budget.trim().length > 50)
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // Prepare clean database record
    const enquiryData = {
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      company_name: company_name?.trim() || null,
      phone: phone?.trim() || null,
      service: service.trim(),
      project_details: project_details.trim(),
      budget: budget?.trim() || null,
    };

    // Save enquiry to Supabase
    const { data, error } = await supabase
      .from("enquiries")
      .insert([enquiryData])
      .select("id, status, created_at")
      .single();

    if (error) {
      logServerError("Supabase enquiry insert", error, req);

      return res.status(500).json({
        success: false,
        message: "Unable to submit your enquiry right now.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully!",
      enquiry: data,
    });

  } catch (error) {
    logServerError("Enquiry controller", error, req);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred.",
    });
  }
};


// GET /api/enquiries
// Admin only: Retrieve all enquiries
const getEnquiries = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      logServerError("Supabase enquiry fetch", error, req);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch enquiries.",
      });
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      enquiries: data,
    });

  } catch (error) {
    logServerError("Get enquiries", error, req);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred.",
    });
  }
};


// PATCH /api/enquiries/:id/status
// Admin only: Update enquiry status

const updateEnquiryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Enquiry ID is required.",
      });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enquiry status.",
        allowedStatuses: ALLOWED_STATUSES,
      });
    }

    // Update the enquiry and insert its history record in one database transaction.
    const { data: result, error } = await supabase.rpc(
      "update_enquiry_status_atomic",
      {
        p_enquiry_id: id,
        p_new_status: status,
        p_changed_by_email: req.user.email,
      }
    );

    if (error) {
      logServerError("Atomic status update", error, req);
      return res.status(500).json({
        success: false,
        message: "Unable to update enquiry status.",
      });
    }

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found.",
      });
    }

    if (!result.changed) {
      return res.status(200).json({
        success: true,
        message: "Status is already up to date.",
        enquiry: result.enquiry,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Enquiry status updated successfully.",
      enquiry: result.enquiry,
    });

  } catch (error) {
    logServerError("Update enquiry status", error, req);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred.",
    });
  }
};


// Update enquiry follow-up date
const updateEnquiryFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { follow_up_date } = req.body || {};

    // Allow clearing the follow-up date with null or empty string
    if (
      follow_up_date !== null &&
      follow_up_date !== "" &&
      follow_up_date !== undefined
    ) {
      if (
        typeof follow_up_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(follow_up_date)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up date. Use YYYY-MM-DD.",
        });
      }

      const parsedDate = new Date(`${follow_up_date}T00:00:00Z`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== follow_up_date
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid calendar date.",
        });
      }
    }

    const savedDate = follow_up_date || null;

    const { data, error } = await supabase
      .from("enquiries")
      .update({
        follow_up_date: savedDate,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, follow_up_date")
      .single();

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Follow-up date updated successfully.",
      enquiry: data,
    });
  } catch (error) {
    logServerError("Follow-up update", error, req);

    return res.status(500).json({
      success: false,
      message: "Unable to update follow-up date.",
    });
  }
};


const getEnquiryStatusHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("enquiry_status_history")
      .select("*")
      .eq("enquiry_id", id)
      .order("changed_at", { ascending: false });

    if (error) {
      logServerError("Status history fetch", error, req);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve status history.",
      });
    }

    return res.status(200).json({
      success: true,
      history: data,
    });

  } catch (error) {
    logServerError("Get status history", error, req);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred.",
    });
  }
};

// POST /api/enquiries/:id/notes
const createEnquiryNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body || {};

    if (!note || typeof note !== "string" || !note.trim()) {
      return res.status(400).json({
        success: false,
        message: "Note cannot be empty.",
      });
    }

    if (note.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Note cannot exceed 2000 characters.",
      });
    }

    const { data, error } = await supabase
      .from("enquiry_notes")
      .insert([{
        enquiry_id: id,
        note: note.trim(),
        created_by_email: req.user?.email || null,
      }])
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: "Internal note saved successfully.",
      note: data,
    });

  } catch (error) {
    logServerError("Create enquiry note", error, req);

    return res.status(500).json({
      success: false,
      message: "Unable to save internal note.",
    });
  }
};


// GET /api/enquiries/:id/notes
const getEnquiryNotes = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("enquiry_notes")
      .select("*")
      .eq("enquiry_id", id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      notes: data,
    });

  } catch (error) {
    logServerError("Get enquiry notes", error, req);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve internal notes.",
    });
  }
};

module.exports = {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
  getEnquiryStatusHistory,
  createEnquiryNote,
  getEnquiryNotes,
  updateEnquiryFollowUp,
};
