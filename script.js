// ===== To-Do List App: задачи в localStorage + DummyJSON Todos API =====

// 1. Адреса API (ключ не нужен)
const API_URL = "https://dummyjson.com/todos";
const API_TOTAL = 254; // столько задач в DummyJSON (id от 1 до 254)
const TIMEOUT_MS = 10000; // ждём ответ не больше 10 секунд

// Ключи для localStorage
const TASKS_KEY = "todoApp.tasks";
const FILTER_KEY = "todoApp.filter";

// 2. Находим элементы на странице
const apiStatus = document.getElementById("apiStatus");
const todayLabel = document.getElementById("today");
const message = document.getElementById("message");
const addForm = document.getElementById("addForm");
const taskInput = document.getElementById("taskInput");
const priorityBtn = document.getElementById("priorityBtn");
const addBtn = document.getElementById("addBtn");
const ideaBtn = document.getElementById("ideaBtn");
const importBtn = document.getElementById("importBtn");
const copyBtn = document.getElementById("copyBtn");
const filterButtons = document.querySelectorAll(".filter");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const progressLabel = document.getElementById("progressLabel");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const updatedAt = document.getElementById("updatedAt");

// Состояние приложения
// Задача: { id, text, done, important, apiId } — apiId есть у задач, загруженных из API
let tasks = loadFromStorage(TASKS_KEY, null);
let filter = loadFromStorage(FILTER_KEY, "all");
let isImportant = false; // нажата ли звёздочка для новой задачи
let busyCount = 0; // сколько запросов идёт сейчас

// ===== Работа с localStorage (в try/catch, чтобы без хранилища всё работало) =====
function loadFromStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // хранилище недоступно (например, приватный режим) — просто не сохраняем
  }
}

function saveTasks() {
  saveToStorage(TASKS_KEY, tasks);
}

// ===== Статус API, сообщения и загрузка =====
function setApiStatus(online) {
  apiStatus.textContent = online ? "API connected" : "API unavailable";
  apiStatus.classList.toggle("is-offline", !online);
  if (online) updatedAt.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = "message" + (type ? " is-" + type : "");
}

// Пока идёт запрос, кнопки API заблокированы и видна надпись Loading
function setLoading(on) {
  busyCount += on ? 1 : -1;
  const busy = busyCount > 0;
  ideaBtn.disabled = busy;
  importBtn.disabled = busy;
  addBtn.disabled = busy;
  addBtn.textContent = busy ? "…" : "Add";
  if (on) showMessage("Loading…", "loading");
}

// ===== Запрос к API с таймаутом и понятными ошибками =====
async function fetchJson(url, options = {}) {
  if (!navigator.onLine) {
    setApiStatus(false);
    throw new Error("No internet connection. Check your network.");
  }

  // AbortController отменит запрос через 10 секунд
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    setApiStatus(false);
    if (error.name === "AbortError") {
      throw new Error("The API did not respond in 10 seconds. Try again later.");
    }
    throw new Error("Cannot reach the API. Check your internet connection.");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    setApiStatus(false);
    throw new Error("Too many requests. Please wait a minute and try again.");
  }
  if (response.status === 404) {
    setApiStatus(true); // API работает, просто такой задачи нет
    throw new Error("This task was not found in the API.");
  }
  if (!response.ok) {
    setApiStatus(false);
    throw new Error("API error " + response.status + ". Try again later.");
  }

  setApiStatus(true);
  return response.json();
}

// Отправка JSON методом POST / PATCH / DELETE
function sendJson(url, method, body) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (body) options.body = JSON.stringify(body);
  return fetchJson(url, options);
}

// ===== Загрузка из API =====

// Случайная идея задачи: GET /todos/random → текст в поле ввода
async function loadIdea() {
  setLoading(true);
  try {
    const data = await fetchJson(API_URL + "/random");
    if (!data || !data.todo) throw new Error("The API returned an empty result. Try again.");
    taskInput.value = data.todo;
    taskInput.focus();
    showMessage("Idea from the API. Press “Add” to save it.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
  }
}

// Импорт 5 задач: GET /todos?limit=5&skip=N (N случайный)
async function loadImport() {
  setLoading(true);
  try {
    const skip = Math.floor(Math.random() * (API_TOTAL - 5));
    const data = await fetchJson(API_URL + "?limit=5&skip=" + skip);
    const list = data && Array.isArray(data.todos) ? data.todos : [];
    if (list.length === 0) throw new Error("The API returned no tasks. Try again.");

    // не добавляем задачи, которые уже есть в списке
    const known = new Set(tasks.map((t) => t.apiId));
    const fresh = list.filter((item) => !known.has(item.id));
    fresh.forEach((item, i) => {
      tasks.push({ id: Date.now() + i, text: item.todo, done: item.completed, important: false, apiId: item.id });
    });
    saveTasks();
    showTasks();
    showMessage(fresh.length ? "Imported " + fresh.length + (fresh.length === 1 ? " task" : " tasks") + " from the API." : "These tasks are already in your list.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
  }
}

// ===== Действия пользователя =====

// Добавление задачи: POST /todos/add (DummyJSON только имитирует сохранение)
async function handleAdd(event) {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    showMessage("Type a task first.", "error");
    taskInput.focus();
    return;
  }

  const task = { id: Date.now(), text, done: false, important: isImportant, apiId: null };
  setLoading(true);
  try {
    const data = await sendJson(API_URL + "/add", "POST", { todo: text, completed: false, userId: 1 });
    task.text = data.todo || text;
    showMessage("Task added and sent to the API.", "success");
  } catch (error) {
    // API недоступно — всё равно сохраняем задачу на этом устройстве
    showMessage(error.message + " The task is saved on this device only.", "error");
  } finally {
    setLoading(false);
  }

  tasks.unshift(task);
  saveTasks();
  taskInput.value = "";
  setImportant(false);
  showTasks();
}

// Отметить выполненной: для задач из API ещё и PATCH /todos/{id}
async function handleToggle(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  showTasks();
  if (task.apiId) await syncTask("PATCH", task, { completed: task.done });
}

// Удаление: для задач из API ещё и DELETE /todos/{id}
async function handleDelete(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  showTasks();
  if (task.apiId) await syncTask("DELETE", task);
}

// Сообщаем API об изменении; при ошибке задача всё равно меняется локально
async function syncTask(method, task, body) {
  try {
    const data = await sendJson(API_URL + "/" + task.apiId, method, body);
    const text = method === "DELETE" && data.isDeleted ? "Task deleted (API confirmed)." : "Task updated (API confirmed).";
    showMessage(text, "success");
  } catch (error) {
    showMessage(error.message + " Changes are saved on this device.", "error");
  }
}

// Звёздочка: важная задача поднимается наверх
function handleImportant(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.important = !task.important;
  saveTasks();
  showTasks();
}

function setImportant(on) {
  isImportant = on;
  priorityBtn.classList.toggle("is-on", on);
  priorityBtn.setAttribute("aria-pressed", String(on));
}

function handleFilterClick(event) {
  filter = event.currentTarget.dataset.filter;
  saveToStorage(FILTER_KEY, filter);
  showTasks();
}

function handleClearDone() {
  const count = tasks.filter((t) => t.done).length;
  if (count === 0) {
    showMessage("There are no completed tasks.", "");
    return;
  }
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  showTasks();
  showMessage("Removed completed tasks: " + count + ".", "success");
}

// Копирует список задач в буфер обмена
async function handleCopy() {
  if (tasks.length === 0) {
    showMessage("The list is empty, nothing to copy.", "error");
    return;
  }
  const text = sortTasks(tasks)
    .map((t) => (t.done ? "[x] " : "[ ] ") + t.text + (t.important ? " ★" : ""))
    .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = "✓ Copied";
    setTimeout(() => (copyBtn.textContent = "📋 Copy list"), 1500);
  } catch {
    showMessage("Copying is not allowed in this browser.", "error");
  }
}

// ===== Вывод на страницу =====

// Важные сверху, выполненные внизу
function sortTasks(list) {
  return [...list].sort((a, b) => Number(a.done) - Number(b.done) || Number(b.important) - Number(a.important));
}

function showTasks() {
  const visible = sortTasks(tasks).filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done));

  taskList.innerHTML = "";
  visible.forEach((task) => taskList.append(createTaskItem(task)));

  emptyState.hidden = visible.length > 0;
  emptyState.textContent = tasks.length === 0 ? "No tasks yet. Add one or press “Import 5”." : "No tasks in this filter.";

  filterButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.filter === filter));
  showProgress();
}

// Одна строка списка: чекбокс, текст, метка API, звезда, удалить
function createTaskItem(task) {
  const li = document.createElement("li");
  li.className = "task" + (task.done ? " is-done" : "") + (task.important ? " is-important" : "");

  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = task.done;
  check.setAttribute("aria-label", "Done");
  check.addEventListener("change", () => handleToggle(task.id));

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text; // textContent — безопасно, без HTML

  li.append(check, text);

  if (task.apiId) {
    const tag = document.createElement("span");
    tag.className = "task-tag";
    tag.textContent = "API #" + task.apiId;
    li.append(tag);
  }

  const star = document.createElement("button");
  star.type = "button";
  star.className = "task-star";
  star.textContent = "★";
  star.title = task.important ? "Not important" : "Important";
  star.addEventListener("click", () => handleImportant(task.id));

  const del = document.createElement("button");
  del.type = "button";
  del.className = "task-delete";
  del.textContent = "✕";
  del.title = "Delete";
  del.addEventListener("click", () => handleDelete(task.id));

  li.append(star, del);
  return li;
}

function showProgress() {
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  progressLabel.textContent = done + " of " + total + " done";
  progressPercent.textContent = percent + "%";
  progressFill.style.width = percent + "%";
  document.getElementById("countAll").textContent = total;
  document.getElementById("countActive").textContent = total - done;
  document.getElementById("countDone").textContent = done;
}

// Проверка связи с API при открытии страницы: GET /todos?limit=1
async function checkApi() {
  try {
    await fetchJson(API_URL + "?limit=1");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ===== Запуск =====
addForm.addEventListener("submit", handleAdd);
priorityBtn.addEventListener("click", () => setImportant(!isImportant));
ideaBtn.addEventListener("click", loadIdea);
importBtn.addEventListener("click", loadImport);
copyBtn.addEventListener("click", handleCopy);
clearDoneBtn.addEventListener("click", handleClearDone);
filterButtons.forEach((btn) => btn.addEventListener("click", handleFilterClick));
window.addEventListener("offline", () => setApiStatus(false));

todayLabel.textContent = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

if (!["all", "active", "done"].includes(filter)) filter = "all";

if (Array.isArray(tasks)) {
  // задачи уже есть в localStorage — показываем их и проверяем API
  showTasks();
  checkApi();
} else {
  // первый запуск: берём 5 стартовых задач из API
  tasks = [];
  showTasks();
  loadImport();
}
