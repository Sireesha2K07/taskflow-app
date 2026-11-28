import { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import "./App.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:4000";

async function api(path, method = "GET", body) {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error || "Request failed", status: res.status };
    return data;
  } catch {
    return { error: `Cannot reach server. Make sure the backend is running on ${API_URL}.` };
  }
}

const COLORS = { high: "var(--bad)", medium: "var(--warn)", low: "var(--ok)" };
const STATUS_COLORS = { todo: "var(--muted)", "in-progress": "var(--accent)", done: "var(--ok)" };
const COLUMNS = [
  { key: "todo", label: "📋 To Do" },
  { key: "in-progress", label: "⚡ In Progress" },
  { key: "done", label: "✅ Done" },
];
const CATEGORIES = ["Design", "Engineering", "Docs", "Marketing", "Research", "Other"];
const isOverdue = (t) => t.status !== "done" && t.dueDate && new Date(t.dueDate) < new Date(new Date().toDateString());

function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const body = mode === "login" ? { email: form.email, password: form.password } : form;
    const data = await api(`/auth/${mode}`, "POST", body);
    setLoading(false);
    if (data.error) return setError(data.error);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    onLogin(data.user);
  }

  return (
    <div className="auth">
      <div className="auth-box">
        <div style={{ textAlign: "center" }}>
          <div className="logo">✓</div>
          <h1>TaskFlow</h1>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>Organize your work, in real time.</p>
        </div>
        <form className="auth-card" onSubmit={submit}>
          <div className="tabs">
            {["login", "register"].map((m) => (
              <button type="button" key={m} className={mode === m ? "on" : ""} onClick={() => { setMode(m); setError(""); }}>
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>
          <div className="stack">
            {mode === "register" && (
              <Field label="Full name"><input value={form.name} onChange={set("name")} placeholder="Your name" required /></Field>
            )}
            <Field label="Email"><input type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" required /></Field>
            <Field label="Password"><input type="password" value={form.password} onChange={set("password")} placeholder="••••••••" required /></Field>
          </div>
          {error && <div className="err">{error}</div>}
          <button className="btn block" style={{ marginTop: 22 }} disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

function TaskModal({ task, onSave, onClose }) {
  const [f, setF] = useState({
    title: task?.title || "", description: task?.description || "", status: task?.status || "todo",
    priority: task?.priority || "medium", category: task?.category || "Other", dueDate: task?.dueDate || "",
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save() {
    if (!f.title.trim()) return setError("Title is required.");
    const data = task ? await api(`/tasks/${task.id}`, "PUT", f) : await api("/tasks", "POST", f);
    if (data.error) return setError(data.error);
    onSave(data);
  }

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-h">
          <h2 style={{ fontSize: 18 }}>{task ? "✏️ Edit Task" : "＋ New Task"}</h2>
          <button onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="stack">
          <Field label="Title"><input value={f.title} onChange={set("title")} placeholder="What needs to be done?" autoFocus /></Field>
          <Field label="Description"><textarea rows={3} value={f.description} onChange={set("description")} placeholder="Add details..." /></Field>
          <div className="row">
            <Field label="Status">
              <select value={f.status} onChange={set("status")}>
                <option value="todo">To Do</option><option value="in-progress">In Progress</option><option value="done">Done</option>
              </select>
            </Field>
            <Field label="Priority">
              <select value={f.priority} onChange={set("priority")}>
                <option value="high">🔴 High</option><option value="medium">🟡 Medium</option><option value="low">🟢 Low</option>
              </select>
            </Field>
          </div>
          <div className="row">
            <Field label="Category">
              <select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="Due date"><input type="date" value={f.dueDate || ""} onChange={set("dueDate")} /></Field>
          </div>
        </div>
        {error && <div className="err">{error}</div>}
        <div className="actions">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={save}>{task ? "Save Changes" : "Create Task"}</button>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatus }) {
  const c = STATUS_COLORS[task.status];
  return (
    <div className={`card ${isOverdue(task) ? "overdue" : ""}`} style={{ borderLeftColor: COLORS[task.priority] }}>
      <div className="card-top">
        <h3 className={task.status === "done" ? "done" : ""}>{task.title}</h3>
        <div className="icons">
          <button onClick={() => onEdit(task)} title="Edit">✏️</button>
          <button onClick={() => onDelete(task.id)} title="Delete">🗑</button>
        </div>
      </div>
      {task.description && <p>{task.description}</p>}
      <div className="card-foot">
        <select value={task.status} onChange={(e) => onStatus(task.id, e.target.value)} style={{ color: c, border: `1px solid ${c}` }}>
          <option value="todo">To Do</option><option value="in-progress">In Progress</option><option value="done">Done</option>
        </select>
        {task.dueDate && (
          <span style={{ color: isOverdue(task) ? "var(--bad)" : undefined }}>
            📅 {new Date(task.dueDate + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
        <span className="tag">{task.category}</span>
      </div>
    </div>
  );
}

function Dashboard({ user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [modal, setModal] = useState(null); // null | "new" | task
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);

  const upsert = useCallback((t) => setTasks((p) => (p.some((x) => x.id === t.id) ? p.map((x) => (x.id === t.id ? t : x)) : [...p, t])), []);

  useEffect(() => {
    let active = true;
    api("/tasks").then((d) => {
      if (!active) return;
      if (d.status === 401 || d.status === 403) return onLogout();
      setTasks(Array.isArray(d) ? d : []);
      setLoading(false);
    });
    const socket = io(API_URL, { auth: { token: localStorage.getItem("token") } });
    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("task:created", upsert);
    socket.on("task:updated", upsert);
    socket.on("task:deleted", ({ id }) => setTasks((p) => p.filter((x) => x.id !== id)));
    return () => { active = false; socket.disconnect(); };
  }, [onLogout, upsert]);

  async function remove(id) {
    const d = await api(`/tasks/${id}`, "DELETE");
    if (!d.error) setTasks((p) => p.filter((x) => x.id !== id));
  }
  async function changeStatus(id, status) {
    const d = await api(`/tasks/${id}`, "PUT", { status });
    if (!d.error) upsert(d);
  }

  const shown = tasks.filter((t) => (filter === "all" || t.status === filter) && t.title.toLowerCase().includes(search.toLowerCase()));
  const stats = [
    ["Total", tasks.length, "var(--accent)"],
    ["In Progress", tasks.filter((t) => t.status === "in-progress").length, "var(--warn)"],
    ["Done", tasks.filter((t) => t.status === "done").length, "var(--ok)"],
    ["Overdue", tasks.filter(isOverdue).length, "var(--bad)"],
  ];

  return (
    <>
      <header>
        <div className="brand">
          <div className="logo">✓</div>TaskFlow
          <span className={`live ${live ? "on" : "off"}`}>{live ? "● Live" : "○ Offline"}</span>
        </div>
        <div className="who">
          <span>👋 {user.name}</span>
          <button className="btn ghost sm" onClick={onLogout}>Sign Out</button>
        </div>
      </header>
      <main>
        <div className="stats">
          {stats.map(([l, v, c]) => (
            <div className="stat" key={l}><b style={{ color: c }}>{v}</b><span>{l}</span></div>
          ))}
        </div>
        <div className="toolbar">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search tasks…" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All Status</option><option value="todo">To Do</option>
            <option value="in-progress">In Progress</option><option value="done">Done</option>
          </select>
          <button className="btn" onClick={() => setModal("new")}>＋ New Task</button>
        </div>
        {loading ? (
          <div className="empty">Loading tasks…</div>
        ) : (
          <div className="board">
            {COLUMNS.map((col) => {
              const items = shown.filter((t) => t.status === col.key);
              return (
                <div key={col.key}>
                  <div className="col-h" style={{ color: STATUS_COLORS[col.key] }}>
                    {col.label}
                    <span className="count" style={{ background: "#ffffff12" }}>{items.length}</span>
                  </div>
                  <div className="col-b">
                    {items.length === 0 ? <div className="empty">No tasks here</div> :
                      items.map((t) => <TaskCard key={t.id} task={t} onEdit={setModal} onDelete={remove} onStatus={changeStatus} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      {modal && (
        <TaskModal task={modal === "new" ? null : modal} onSave={(t) => { upsert(t); setModal(null); }} onClose={() => setModal(null)} />
      )}
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return localStorage.getItem("token") ? JSON.parse(localStorage.getItem("user")) : null; } catch { return null; }
  });
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);
  return user ? <Dashboard user={user} onLogout={logout} /> : <AuthScreen onLogin={setUser} />;
}
