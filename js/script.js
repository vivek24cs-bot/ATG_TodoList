// ===== Storage keys =====
const TASKS_KEY = "tasks";
const NOTE_KEY = "notepad";
const THEME_KEY = "theme";

// ===== Elements =====
const themeToggle = document.getElementById("theme-toggle");
const notepadBtn = document.getElementById("notepad-btn");
const notepad = document.getElementById("notepad");
const notepadClose = document.getElementById("notepad-close");
const notepadText = document.getElementById("notepad-text");
const notepadStatus = document.getElementById("notepad-status");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const dueDateInput = document.getElementById("due-date");
const dueTimeInput = document.getElementById("due-time");
const priorityInput = document.getElementById("priority");
const taskList = document.getElementById("task-list");
const emptyMsg = document.getElementById("empty-msg");

const filterButtons = document.querySelectorAll(".filter-pill");
const dueFilters = document.getElementById("due-filters");
const dueButtons = document.querySelectorAll(".due-btn");
const countAll = document.getElementById("count-all");
const countActive = document.getElementById("count-active");
const countCompleted = document.getElementById("count-completed");

// ===== State =====
let tasks = JSON.parse(localStorage.getItem(TASKS_KEY)) || [];
let currentFilter = "all";
let currentDue = "all";

// ===== 1. Dark / Light Mode Toggle =====
function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  themeToggle.setAttribute("aria-pressed", isDark);
}

applyTheme(localStorage.getItem(THEME_KEY) === "dark");

themeToggle.addEventListener("click", () => {
  const isDark = !document.body.classList.contains("dark-mode");
  applyTheme(isDark);
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
});

// ===== 2. Notepad (auto-save) =====
notepadText.value = localStorage.getItem(NOTE_KEY) || "";
let noteTimer;

notepadText.addEventListener("input", () => {
  notepadStatus.textContent = "Saving...";
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    localStorage.setItem(NOTE_KEY, notepadText.value);
    notepadStatus.textContent = "Saved";
  }, 400);
});

notepadBtn.addEventListener("click", () => notepad.classList.remove("hidden"));
notepadClose.addEventListener("click", () => notepad.classList.add("hidden"));
notepad.addEventListener("click", (e) => {
  if (e.target === notepad) notepad.classList.add("hidden");
});

// ===== 3. Date helpers =====
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

function matchesDue(task, due) {
  if (due === "all") return true;
  if (!task.dueDate) return false;

  const today = dateOffset(0);
  if (due === "today") return task.dueDate === today;
  if (due === "tomorrow") return task.dueDate === dateOffset(1);
  if (due === "week") {
    // "This week" = today up to Sunday
    const daysToSunday = (7 - new Date().getDay()) % 7;
    return task.dueDate >= today && task.dueDate <= dateOffset(daysToSunday);
  }
  return true;
}

// ===== 4. Display helpers =====
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatCreated(isoString) {
  return new Date(isoString).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDue(task) {
  if (!task.dueDate) return "";
  const [y, m, d] = task.dueDate.split("-");
  const date = `${d}/${m}/${y}`;
  return task.dueTime ? `Due: ${date} at ${task.dueTime}` : `Due: ${date}`;
}

// ===== 5. Storage and rendering =====
function save() {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function getVisibleTasks() {
  return tasks.filter((t) => {
    if (currentFilter === "active") return !t.completed && matchesDue(t, currentDue);
    if (currentFilter === "completed") return t.completed;
    return true;
  });
}

function taskTemplate(task) {
  const statusClass = task.completed ? "status-completed" : "status-active";
  const due = formatDue(task);

  return `
    <li class="task-item ${statusClass}" data-id="${task.id}">
      <div class="task-main">
        <div class="task-text">${escapeHTML(task.text)}</div>
        <div class="task-info">
          <span class="priority priority-${task.priority}">${capitalize(task.priority)}</span>
            ${due ? `<span class="due-tag">${due}</span>` : ""}
          <span>Created: ${formatCreated(task.createdAt)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="done-btn" data-action="toggle">${task.completed ? "Undo" : "Done"}</button>
        <button class="edit-btn" data-action="edit">Edit</button>
        <button class="delete-btn" data-action="delete">Delete</button>
      </div>
    </li>`;
}

function updateCounters() {
  countAll.textContent = tasks.length;
  countActive.textContent = tasks.filter((t) => !t.completed).length;
  countCompleted.textContent = tasks.filter((t) => t.completed).length;
}

function render() {
  const visible = getVisibleTasks();
  taskList.innerHTML = visible.map(taskTemplate).join("");
  updateCounters();

  if (visible.length === 0) {
    emptyMsg.textContent =
      tasks.length === 0 ? "No tasks yet. Add your first task above!" : "No tasks match this filter.";
    emptyMsg.style.display = "block";
  } else {
    emptyMsg.style.display = "none";
  }
}

// ===== 6. Add task =====
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const text = taskInput.value.trim();
  if (text === "") {
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: Date.now().toString(),
    text: text,
    completed: false,
    priority: priorityInput.value,
    dueDate: dueDateInput.value,
    dueTime: dueDateInput.value ? dueTimeInput.value : "",
    createdAt: new Date().toISOString(),
  });

  taskInput.value = "";
  dueDateInput.value = "";
  dueTimeInput.value = "";
  priorityInput.value = "medium";

  save();
  render();
});

// ===== 7. Complete, edit, delete (event delegation) =====
taskList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = btn.closest(".task-item").dataset.id;
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const action = btn.dataset.action;

  if (action === "toggle") {
    task.completed = !task.completed;
  } else if (action === "edit") {
    const newText = prompt("Edit your task:", task.text);
    if (newText !== null && newText.trim() !== "") {
      task.text = newText.trim();
    }
  } else if (action === "delete") {
    if (!confirm("Delete this task?")) return;
    tasks = tasks.filter((t) => t.id !== id);
  }

  save();
  render();
});

// ===== 8. Filters =====
function updateFilterUI() {
  filterButtons.forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.filter === currentFilter);
  });

  // Due sub-filters only appear under Active
  dueFilters.classList.toggle("hidden", currentFilter !== "active");

  dueButtons.forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.due === currentDue);
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    currentDue = "all";
    updateFilterUI();
    render();
  });
});

dueButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentDue = btn.dataset.due;
    updateFilterUI();
    render();
  });
});

// ===== 9. Start =====
updateFilterUI();
render();