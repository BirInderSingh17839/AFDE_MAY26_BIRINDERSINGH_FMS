/**
 * Service layer wrapping all feedback-related API calls.
 * Keeping HTTP logic out of components for cleaner architecture.
 */

import api from "../api";

export const feedbackService = {
  getAll: () => api.get("/feedback").then((r) => r.data),

  getById: (id) => api.get(`/feedback/${id}`).then((r) => r.data),

  create: (payload) => api.post("/feedback", payload).then((r) => r.data),

  update: (id, payload) => api.put(`/feedback/${id}`, payload).then((r) => r.data),

  remove: (id) => api.delete(`/feedback/${id}`).then((r) => r.data),

  search: ({ keyword, rating, programName }) => {
    const params = {};
    if (keyword) params.keyword = keyword;
    if (rating) params.rating = rating;
    if (programName) params.program_name = programName;
    return api.get("/search", { params }).then((r) => r.data);
  },

  getStats: () => api.get("/stats").then((r) => r.data),
};
