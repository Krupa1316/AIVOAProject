import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as api from "../../api/client";

export const EMPTY_DRAFT = {
  complaint_source: "",
  customer_name: "",
  customer_contact: "",

  product_name: "",
  product_strength: "",
  batch_number: "",
  manufacturing_site: "",
  manufacturing_date: "",
  expiry_date: "",
  quantity_affected: "",

  facility_site_block: "",
  impacted_npm: "",

  complaint_type: "",
  complaint_date: "",
  description: "",

  summary: "",
  risk_level: "",
  priority: "",
  risk_rationale: "",
  suggested_next_action: "",
  capa_recommended: false,

  status: "Pending Triage",
};

function buildConfirmationMessage(result) {
  const product = result.product_name || "the product";
  const batch = result.batch_number ? ` (Batch ${result.batch_number})` : "";
  const risk = result.risk_level ? `${result.risk_level} severity` : "an initial severity";
  const priority = result.priority ? `, ${result.priority} priority` : "";
  const capa = result.capa_recommended ? " CAPA is recommended." : "";
  return (
    `Complaint parsed successfully. I've extracted the details for ${product}${batch} and completed an ` +
    `initial risk assessment: ${risk}${priority}.${capa} Review the form on the left, and let me know if ` +
    `anything needs correcting.`
  );
}

export const analyzeComplaint = createAsyncThunk(
  "complaints/analyze",
  async ({ file, text }) => {
    if (file) return api.analyzeFile(file);
    return api.analyzeText(text);
  }
);

export const sendChatMessage = createAsyncThunk(
  "complaints/sendChatMessage",
  async ({ message }, { getState }) => {
    const { draft, chatMessages } = getState().complaints;
    return api.sendChatMessage({ complaint: draft, history: chatMessages, message });
  }
);

export const saveComplaint = createAsyncThunk(
  "complaints/save",
  async (complaint) => api.saveComplaint(complaint)
);

export const loadComplaints = createAsyncThunk(
  "complaints/loadAll",
  async () => api.fetchComplaints()
);

export const fetchComplaintDetail = createAsyncThunk(
  "complaints/fetchDetail",
  async (id) => api.fetchComplaint(id)
);

export const updateComplaintDetail = createAsyncThunk(
  "complaints/updateDetail",
  async ({ id, updates }) => api.updateComplaint(id, updates)
);

const initialState = {
  draft: { ...EMPTY_DRAFT },
  hasAnalyzed: false,
  lastUpdatedFields: [],

  chatMessages: [],
  chatStatus: "idle", // idle | analyzing | thinking | failed

  list: [],
  listStatus: "idle",
  saveStatus: "idle",

  detail: null,
  detailStatus: "idle",
  updateStatus: "idle",

  error: null,
};

const complaintsSlice = createSlice({
  name: "complaints",
  initialState,
  reducers: {
    updateDraftField(state, action) {
      const { field, value } = action.payload;
      state.draft[field] = value;
    },
    resetDraft(state) {
      state.draft = { ...EMPTY_DRAFT };
      state.hasAnalyzed = false;
      state.lastUpdatedFields = [];
      state.chatMessages = [];
      state.chatStatus = "idle";
      state.saveStatus = "idle";
      state.error = null;
    },
    clearFieldHighlights(state) {
      state.lastUpdatedFields = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(analyzeComplaint.pending, (state, action) => {
        state.chatStatus = "analyzing";
        state.error = null;
        const { file, text } = action.meta.arg;
        state.chatMessages.push({
          role: "user",
          content: file ? text || "" : text,
          attachment: file ? file.name : null,
        });
      })
      .addCase(analyzeComplaint.fulfilled, (state, action) => {
        state.chatStatus = "idle";
        state.hasAnalyzed = true;
        state.draft = { ...state.draft, ...action.payload };
        state.chatMessages.push({ role: "assistant", content: buildConfirmationMessage(action.payload) });
      })
      .addCase(analyzeComplaint.rejected, (state, action) => {
        state.chatStatus = "failed";
        state.error = action.error.message;
        state.chatMessages.push({
          role: "assistant",
          content: "Sorry, I couldn't process that complaint. Please try again.",
        });
      })
      .addCase(sendChatMessage.pending, (state, action) => {
        state.chatStatus = "thinking";
        state.chatMessages.push({ role: "user", content: action.meta.arg.message });
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.chatStatus = "idle";
        const { field_updates, reply } = action.payload;
        const updatedKeys = Object.keys(field_updates || {});
        if (updatedKeys.length > 0) {
          state.draft = { ...state.draft, ...field_updates };
          state.lastUpdatedFields = updatedKeys;
        }
        state.chatMessages.push({ role: "assistant", content: reply });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.chatStatus = "failed";
        state.error = action.error.message;
        state.chatMessages.push({
          role: "assistant",
          content: "Sorry, I couldn't process that message. Please try again.",
        });
      })
      .addCase(saveComplaint.pending, (state) => {
        state.saveStatus = "loading";
        state.error = null;
      })
      .addCase(saveComplaint.fulfilled, (state, action) => {
        state.saveStatus = "succeeded";
        state.list.unshift(action.payload);
        state.draft = { ...EMPTY_DRAFT };
        state.hasAnalyzed = false;
        state.lastUpdatedFields = [];
        state.chatMessages = [];
        state.chatStatus = "idle";
      })
      .addCase(saveComplaint.rejected, (state, action) => {
        state.saveStatus = "failed";
        state.error = action.error.message;
      })
      .addCase(loadComplaints.pending, (state) => {
        state.listStatus = "loading";
      })
      .addCase(loadComplaints.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.list = action.payload;
      })
      .addCase(loadComplaints.rejected, (state, action) => {
        state.listStatus = "failed";
        state.error = action.error.message;
      })
      .addCase(fetchComplaintDetail.pending, (state) => {
        state.detailStatus = "loading";
        state.detail = null;
      })
      .addCase(fetchComplaintDetail.fulfilled, (state, action) => {
        state.detailStatus = "succeeded";
        state.detail = action.payload;
      })
      .addCase(fetchComplaintDetail.rejected, (state, action) => {
        state.detailStatus = "failed";
        state.error = action.error.message;
      })
      .addCase(updateComplaintDetail.pending, (state) => {
        state.updateStatus = "loading";
      })
      .addCase(updateComplaintDetail.fulfilled, (state, action) => {
        state.updateStatus = "succeeded";
        state.detail = action.payload;
        const idx = state.list.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      })
      .addCase(updateComplaintDetail.rejected, (state, action) => {
        state.updateStatus = "failed";
        state.error = action.error.message;
      });
  },
});

export const { updateDraftField, resetDraft, clearFieldHighlights } = complaintsSlice.actions;
export default complaintsSlice.reducer;
