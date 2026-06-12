/* Thin wrapper around the LMS REST API. */
const API = (() => {
  const BASE = "/api";

  async function request(path, options = {}) {
    const res = await fetch(BASE + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (body.detail) {
          detail = typeof body.detail === "string"
            ? body.detail
            : body.detail.map((d) => d.msg).join(", ");
        }
      } catch (_) { /* non-JSON error body */ }
      throw new Error(detail);
    }
    return res.status === 204 ? null : res.json();
  }

  const qs = (params) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== "")
    );
    const str = new URLSearchParams(clean).toString();
    return str ? `?${str}` : "";
  };

  return {
    listCourses: (params = {}) => request(`/courses${qs(params)}`),
    createCourse: (data) => request("/courses", { method: "POST", body: JSON.stringify(data) }),
    getCourse: (id) => request(`/courses/${id}`),
    updateCourse: (id, data) => request(`/courses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    deleteCourse: (id) => request(`/courses/${id}`, { method: "DELETE" }),

    listLessons: (courseId, params = {}) => request(`/courses/${courseId}/lessons${qs(params)}`),
    createLesson: (courseId, data) => request(`/courses/${courseId}/lessons`, { method: "POST", body: JSON.stringify(data) }),
    updateLesson: (id, data) => request(`/lessons/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    deleteLesson: (id) => request(`/lessons/${id}`, { method: "DELETE" }),
  };
})();
