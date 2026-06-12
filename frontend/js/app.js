/* LMS DJoms — vanilla JS single-page app with hash routing. */
(() => {
  const view = document.getElementById("view");
  const searchInput = document.getElementById("search-input");
  const modalOverlay = document.getElementById("modal-overlay");
  const modalBody = document.getElementById("modal-body");
  const toastContainer = document.getElementById("toast-container");

  const PRIORITIES = ["high", "medium", "low"];
  const STATUSES = {
    not_started: "Not started",
    in_progress: "In progress",
    completed: "Completed",
  };

  const state = {
    search: "",
    coursePriority: "",
    courseSort: "updated",
    lessonPriority: "",
    lessonStatus: "",
    lessonSort: "position",
  };

  /* ---------- Helpers ---------- */

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function toast(message, isError = false) {
    const el = document.createElement("div");
    el.className = `toast${isError ? " error" : ""}`;
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  const priorityBadge = (p) =>
    `<span class="badge badge-${p}">${p}</span>`;

  const statusBadge = (s) =>
    `<span class="badge badge-status badge-${s}">${STATUSES[s]}</span>`;

  /* ---------- Modal ---------- */

  function openModal(html) {
    modalBody.innerHTML = html;
    modalOverlay.classList.remove("hidden");
    const first = modalBody.querySelector("input, textarea, select");
    if (first) first.focus();
  }

  function closeModal() {
    modalOverlay.classList.add("hidden");
    modalBody.innerHTML = "";
  }

  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  function prioritySelect(id, value) {
    return `
      <select id="${id}">
        ${PRIORITIES.map((p) =>
          `<option value="${p}" ${p === value ? "selected" : ""}>${cap(p)}</option>`
        ).join("")}
      </select>`;
  }

  /* ---------- Course forms ---------- */

  function courseFormModal(course = null) {
    openModal(`
      <h2>${course ? "Edit course" : "New course"}</h2>
      <form id="course-form">
        <div class="form-group">
          <label for="cf-title">Title</label>
          <input type="text" id="cf-title" maxlength="200" required
                 value="${esc(course?.title ?? "")}" placeholder="e.g. Intro to Python" />
        </div>
        <div class="form-group">
          <label for="cf-desc">Description</label>
          <textarea id="cf-desc" placeholder="What is this course about?">${esc(course?.description ?? "")}</textarea>
        </div>
        <div class="form-group">
          <label for="cf-priority">Priority</label>
          ${prioritySelect("cf-priority", course?.priority ?? "medium")}
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${course ? "Save changes" : "Create course"}</button>
        </div>
      </form>
    `);

    modalBody.querySelector("[data-close]").onclick = closeModal;
    modalBody.querySelector("#course-form").onsubmit = async (e) => {
      e.preventDefault();
      const data = {
        title: document.getElementById("cf-title").value.trim(),
        description: document.getElementById("cf-desc").value.trim(),
        priority: document.getElementById("cf-priority").value,
      };
      if (!data.title) return;
      try {
        if (course) {
          await API.updateCourse(course.id, data);
          toast("Course updated");
        } else {
          await API.createCourse(data);
          toast("Course created");
        }
        closeModal();
        render();
      } catch (err) {
        toast(err.message, true);
      }
    };
  }

  function confirmModal({ title, text, confirmLabel, onConfirm }) {
    openModal(`
      <h2>${esc(title)}</h2>
      <p class="confirm-text">${esc(text)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-close>Cancel</button>
        <button type="button" class="btn btn-danger" data-confirm>${esc(confirmLabel)}</button>
      </div>
    `);
    modalBody.querySelector("[data-close]").onclick = closeModal;
    modalBody.querySelector("[data-confirm]").onclick = async () => {
      try {
        await onConfirm();
        closeModal();
        render();
      } catch (err) {
        toast(err.message, true);
      }
    };
  }

  /* ---------- Lesson form ---------- */

  function lessonFormModal(courseId, lesson = null) {
    openModal(`
      <h2>${lesson ? "Edit lesson" : "New lesson"}</h2>
      <form id="lesson-form">
        <div class="form-group">
          <label for="lf-title">Title</label>
          <input type="text" id="lf-title" maxlength="200" required
                 value="${esc(lesson?.title ?? "")}" placeholder="e.g. Variables and types" />
        </div>
        <div class="form-group">
          <label for="lf-content">Notes / content</label>
          <textarea id="lf-content" placeholder="Lesson notes, links, material…">${esc(lesson?.content ?? "")}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="lf-priority">Priority</label>
            ${prioritySelect("lf-priority", lesson?.priority ?? "medium")}
          </div>
          <div class="form-group">
            <label for="lf-status">Status</label>
            <select id="lf-status">
              ${Object.entries(STATUSES).map(([v, label]) =>
                `<option value="${v}" ${lesson?.status === v ? "selected" : ""}>${label}</option>`
              ).join("")}
            </select>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${lesson ? "Save changes" : "Add lesson"}</button>
        </div>
      </form>
    `);

    modalBody.querySelector("[data-close]").onclick = closeModal;
    modalBody.querySelector("#lesson-form").onsubmit = async (e) => {
      e.preventDefault();
      const data = {
        title: document.getElementById("lf-title").value.trim(),
        content: document.getElementById("lf-content").value.trim(),
        priority: document.getElementById("lf-priority").value,
        status: document.getElementById("lf-status").value,
      };
      if (!data.title) return;
      try {
        if (lesson) {
          await API.updateLesson(lesson.id, data);
          toast("Lesson updated");
        } else {
          await API.createLesson(courseId, data);
          toast("Lesson added");
        }
        closeModal();
        render();
      } catch (err) {
        toast(err.message, true);
      }
    };
  }

  /* ---------- Courses view ---------- */

  async function renderCourses() {
    searchInput.placeholder = "Search courses…";
    let courses;
    try {
      courses = await API.listCourses({
        search: state.search,
        priority: state.coursePriority,
        sort: state.courseSort,
      });
    } catch (err) {
      view.innerHTML = `<div class="empty-state"><h2>Could not load courses</h2><p>${esc(err.message)}</p></div>`;
      return;
    }

    const hasFilters = state.search || state.coursePriority;

    view.innerHTML = `
      <div class="view-header">
        <h1>My Courses</h1>
        <button class="btn btn-primary" id="new-course-btn">+ New Course</button>
      </div>
      <div class="toolbar">
        <div class="filter-group" role="group" aria-label="Filter by priority">
          ${["", ...PRIORITIES].map((p) => `
            <button class="chip ${state.coursePriority === p ? "active" : ""}" data-priority="${p}">
              ${p ? cap(p) : "All"}
            </button>`).join("")}
        </div>
        <div class="toolbar-spacer"></div>
        ${hasFilters ? `<button class="clear-filters" id="clear-filters">Clear filters</button>` : ""}
        <select class="select" id="course-sort" aria-label="Sort courses">
          <option value="updated" ${state.courseSort === "updated" ? "selected" : ""}>Recently updated</option>
          <option value="created" ${state.courseSort === "created" ? "selected" : ""}>Newest first</option>
          <option value="title" ${state.courseSort === "title" ? "selected" : ""}>Title A–Z</option>
          <option value="priority" ${state.courseSort === "priority" ? "selected" : ""}>Priority</option>
        </select>
      </div>
      ${courses.length === 0
        ? `<div class="empty-state">
             <span class="emoji">📚</span>
             <h2>${hasFilters ? "No courses match" : "No courses yet"}</h2>
             <p>${hasFilters ? "Try adjusting your search or filters." : "Create your first course to get started."}</p>
             ${hasFilters ? "" : `<button class="btn btn-primary" id="empty-new-course">+ New Course</button>`}
           </div>`
        : `<div class="card-grid">
            ${courses.map((c) => {
              const pct = c.lesson_count ? Math.round((c.completed_count / c.lesson_count) * 100) : 0;
              return `
              <article class="card" data-id="${c.id}" tabindex="0" role="link" aria-label="${esc(c.title)}">
                <div class="card-top">
                  <h3>${esc(c.title)}</h3>
                  <div class="card-actions">
                    <button class="icon-btn" data-edit="${c.id}" title="Edit course" aria-label="Edit">✏️</button>
                    <button class="icon-btn danger" data-delete="${c.id}" title="Delete course" aria-label="Delete">🗑️</button>
                  </div>
                </div>
                ${c.description ? `<p class="card-desc">${esc(c.description)}</p>` : ""}
                <div class="card-footer">
                  ${priorityBadge(c.priority)}
                  <div class="progress-wrap">
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                    <span class="progress-label">${c.completed_count}/${c.lesson_count}</span>
                  </div>
                </div>
              </article>`;
            }).join("")}
          </div>`
      }`;

    const newBtn = document.getElementById("new-course-btn");
    if (newBtn) newBtn.onclick = () => courseFormModal();
    const emptyNew = document.getElementById("empty-new-course");
    if (emptyNew) emptyNew.onclick = () => courseFormModal();

    document.getElementById("course-sort").onchange = (e) => {
      state.courseSort = e.target.value;
      render();
    };

    const clear = document.getElementById("clear-filters");
    if (clear) clear.onclick = () => {
      state.search = "";
      state.coursePriority = "";
      searchInput.value = "";
      render();
    };

    view.querySelectorAll(".chip[data-priority]").forEach((chip) => {
      chip.onclick = () => {
        state.coursePriority = chip.dataset.priority;
        render();
      };
    });

    view.querySelectorAll(".card").forEach((card) => {
      const id = card.dataset.id;
      const open = () => { location.hash = `#/course/${id}`; };
      card.addEventListener("click", (e) => {
        if (e.target.closest(".icon-btn")) return;
        open();
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.target.closest(".icon-btn")) open();
      });
    });

    view.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.onclick = async () => {
        const course = await API.getCourse(btn.dataset.edit);
        courseFormModal(course);
      };
    });

    view.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.onclick = () => confirmModal({
        title: "Delete course?",
        text: "This will permanently delete the course and all of its lessons.",
        confirmLabel: "Delete course",
        onConfirm: async () => {
          await API.deleteCourse(btn.dataset.delete);
          toast("Course deleted");
        },
      });
    });
  }

  /* ---------- Course detail view ---------- */

  async function renderCourseDetail(courseId) {
    searchInput.placeholder = "Search lessons…";
    let course, lessons;
    try {
      course = await API.getCourse(courseId);
      lessons = await API.listLessons(courseId, {
        search: state.search,
        priority: state.lessonPriority,
        status: state.lessonStatus,
        sort: state.lessonSort,
      });
    } catch (err) {
      view.innerHTML = `
        <a href="#/" class="back-link">← Back to courses</a>
        <div class="empty-state"><h2>Could not load course</h2><p>${esc(err.message)}</p></div>`;
      return;
    }

    const pct = course.lesson_count
      ? Math.round((course.completed_count / course.lesson_count) * 100) : 0;
    const hasFilters = state.search || state.lessonPriority || state.lessonStatus;

    view.innerHTML = `
      <a href="#/" class="back-link">← Back to courses</a>
      <div class="view-header">
        <h1>${esc(course.title)}</h1>
        ${priorityBadge(course.priority)}
        <button class="btn btn-primary" id="new-lesson-btn">+ Add Lesson</button>
      </div>
      ${course.description ? `<p class="view-sub">${esc(course.description)}</p>` : ""}
      <div class="toolbar">
        <div class="progress-wrap" style="max-width:260px">
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          <span class="progress-label">${course.completed_count} of ${course.lesson_count} completed</span>
        </div>
      </div>
      <div class="toolbar">
        <div class="filter-group" role="group" aria-label="Filter by priority">
          ${["", ...PRIORITIES].map((p) => `
            <button class="chip ${state.lessonPriority === p ? "active" : ""}" data-priority="${p}">
              ${p ? cap(p) : "All"}
            </button>`).join("")}
        </div>
        <select class="select" id="status-filter" aria-label="Filter by status">
          <option value="">Any status</option>
          ${Object.entries(STATUSES).map(([v, label]) =>
            `<option value="${v}" ${state.lessonStatus === v ? "selected" : ""}>${label}</option>`
          ).join("")}
        </select>
        <div class="toolbar-spacer"></div>
        ${hasFilters ? `<button class="clear-filters" id="clear-filters">Clear filters</button>` : ""}
        <select class="select" id="lesson-sort" aria-label="Sort lessons">
          <option value="position" ${state.lessonSort === "position" ? "selected" : ""}>Course order</option>
          <option value="title" ${state.lessonSort === "title" ? "selected" : ""}>Title A–Z</option>
          <option value="priority" ${state.lessonSort === "priority" ? "selected" : ""}>Priority</option>
          <option value="updated" ${state.lessonSort === "updated" ? "selected" : ""}>Recently updated</option>
        </select>
      </div>
      ${lessons.length === 0
        ? `<div class="empty-state">
             <span class="emoji">📝</span>
             <h2>${hasFilters ? "No lessons match" : "No lessons yet"}</h2>
             <p>${hasFilters ? "Try adjusting your search or filters." : "Add the first lesson to this course."}</p>
             ${hasFilters ? "" : `<button class="btn btn-primary" id="empty-new-lesson">+ Add Lesson</button>`}
           </div>`
        : `<div class="lesson-list">
            ${lessons.map((l) => `
              <div class="lesson-item ${l.status === "completed" ? "completed" : ""}" data-id="${l.id}">
                <input type="checkbox" class="lesson-check" ${l.status === "completed" ? "checked" : ""}
                       title="Mark completed" aria-label="Mark lesson completed" data-toggle="${l.id}" />
                <div class="lesson-main">
                  <p class="lesson-title">${esc(l.title)}</p>
                  ${l.content ? `<p class="lesson-content">${esc(l.content)}</p>` : ""}
                </div>
                <div class="lesson-meta">
                  ${priorityBadge(l.priority)}
                  ${statusBadge(l.status)}
                  <button class="icon-btn" data-edit="${l.id}" title="Edit lesson" aria-label="Edit">✏️</button>
                  <button class="icon-btn danger" data-delete="${l.id}" title="Delete lesson" aria-label="Delete">🗑️</button>
                </div>
              </div>`).join("")}
          </div>`
      }`;

    const newBtn = document.getElementById("new-lesson-btn");
    if (newBtn) newBtn.onclick = () => lessonFormModal(courseId);
    const emptyNew = document.getElementById("empty-new-lesson");
    if (emptyNew) emptyNew.onclick = () => lessonFormModal(courseId);

    view.querySelectorAll(".chip[data-priority]").forEach((chip) => {
      chip.onclick = () => {
        state.lessonPriority = chip.dataset.priority;
        render();
      };
    });

    document.getElementById("status-filter").onchange = (e) => {
      state.lessonStatus = e.target.value;
      render();
    };

    document.getElementById("lesson-sort").onchange = (e) => {
      state.lessonSort = e.target.value;
      render();
    };

    const clear = document.getElementById("clear-filters");
    if (clear) clear.onclick = () => {
      state.search = "";
      state.lessonPriority = "";
      state.lessonStatus = "";
      searchInput.value = "";
      render();
    };

    view.querySelectorAll("[data-toggle]").forEach((cb) => {
      cb.onchange = async () => {
        try {
          await API.updateLesson(cb.dataset.toggle, {
            status: cb.checked ? "completed" : "not_started",
          });
          render();
        } catch (err) {
          toast(err.message, true);
        }
      };
    });

    view.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.onclick = () => {
        const lesson = lessons.find((l) => l.id === Number(btn.dataset.edit));
        lessonFormModal(courseId, lesson);
      };
    });

    view.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.onclick = () => confirmModal({
        title: "Delete lesson?",
        text: "This will permanently delete this lesson.",
        confirmLabel: "Delete lesson",
        onConfirm: async () => {
          await API.deleteLesson(btn.dataset.delete);
          toast("Lesson deleted");
        },
      });
    });
  }

  /* ---------- Router ---------- */

  function currentRoute() {
    const hash = location.hash || "#/";
    const match = hash.match(/^#\/course\/(\d+)/);
    return match ? { name: "course", id: match[1] } : { name: "home" };
  }

  function render() {
    const route = currentRoute();
    if (route.name === "course") {
      renderCourseDetail(route.id);
    } else {
      renderCourses();
    }
  }

  window.addEventListener("hashchange", () => {
    state.search = "";
    searchInput.value = "";
    render();
  });

  searchInput.addEventListener("input", debounce(() => {
    state.search = searchInput.value.trim();
    render();
  }, 300));

  render();
})();
