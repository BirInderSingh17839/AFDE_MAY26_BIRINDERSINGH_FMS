/**
 * Service layer wrapping all feedback-related API calls.
 *
 * Reads are cached for ~30s (see cache.js) so that revisiting the dashboard
 * doesn't trigger a fresh round-trip on every navigation. Writes invalidate
 * the relevant cache keys so the UI never shows stale data after a mutation.
 */

import api from "../api";
import { cached, cacheInvalidate } from "./cache";

const KEYS = {
  list:  (limit) => `feedback:list:${limit}`,
  byId:  (id) => `feedback:byId:${id}`,
  stats: "feedback:stats",
};

export const feedbackService = {
  /**
   * Get feedback records. `limit` is passed to the backend so the Dashboard
   * doesn't pull more than it needs (default backend max is 500).
   */
  getAll: (limit = 100) =>
    cached(KEYS.list(limit), () =>
      api.get("/feedback", { params: { limit } }).then((r) => r.data),
    ),

  getById: (id) =>
    cached(KEYS.byId(id), () => api.get(`/feedback/${id}`).then((r) => r.data)),

  create: async (payload) => {
    const { data } = await api.post("/feedback", payload);
    cacheInvalidate("feedback:");
    return data;
  },

  update: async (id, payload) => {
    const { data } = await api.put(`/feedback/${id}`, payload);
    cacheInvalidate("feedback:");
    return data;
  },

  remove: async (id) => {
    const { data } = await api.delete(`/feedback/${id}`);
    cacheInvalidate("feedback:");
    return data;
  },

  /** Search bypasses the cache — filters are user-driven and stay fresh. */
  search: ({ keyword, rating, programName } = {}) => {
    const params = {};
    if (keyword) params.keyword = keyword;
    if (rating)  params.rating = rating;
    if (programName) params.program_name = programName;
    return api.get("/search", { params }).then((r) => r.data);
  },

  getStats: () => cached(KEYS.stats, () => api.get("/stats").then((r) => r.data)),

  /** Force-evict everything (used on logout / after ETL load). */
  invalidate: () => cacheInvalidate("feedback:"),
};
