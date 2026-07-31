import axios from "axios";

const client = axios.create({
  baseURL: "/api/complaints",
});

export function analyzeFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  return client.post("/analyze", formData).then((res) => res.data);
}

export function analyzeText(text) {
  const formData = new FormData();
  formData.append("text", text);
  return client.post("/analyze", formData).then((res) => res.data);
}

export function sendChatMessage({ complaint, history, message }) {
  return client.post("/chat", { complaint, history, message }).then((res) => res.data);
}

export function saveComplaint(complaint) {
  return client.post("", complaint).then((res) => res.data);
}

export function fetchComplaints() {
  return client.get("").then((res) => res.data);
}

export function fetchComplaint(id) {
  return client.get(`/${id}`).then((res) => res.data);
}

export function updateComplaint(id, updates) {
  return client.patch(`/${id}`, updates).then((res) => res.data);
}
