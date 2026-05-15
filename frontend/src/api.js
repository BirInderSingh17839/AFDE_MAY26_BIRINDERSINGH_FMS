/**
 * Axios instance configured to talk to the FastAPI backend.
 * Override the base URL with REACT_APP_API_URL if your backend runs elsewhere.
 */

import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

export default api;
