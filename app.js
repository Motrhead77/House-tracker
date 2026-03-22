const CATEGORIES = ['repairs', 'documents', 'appointments', 'listing', 'general'];
const CATEGORY_ICONS = {
  repairs: '🔧',
  documents: '📄',
  appointments: '📅',
  listing: '🏷️',
  general: '📝'
};

let tasks = JSON.parse(localStorage.getItem('house-tasks') || '[]');
let currentCat = 'repairs';

function saveTasks() {
  localStorage.setItem('house-tasks', JSON.stringify(tasks));
}

function addTask(text, priority) {
  if (!text.trim()) return;
  tasks.push({
    id: Date.now(),
    text: text.trim(),
    category: currentCat,
    priority,
    done: false,
    created: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; saveTasks(); render(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

function render() {
  const list = document.getElementById('task-list');
  const catTasks = tasks.filter(t => t.category === currentCat);
  const done = catTasks.filter(t => t.done).length;

  // Stats
  document.getElementById('stats-text').textContent =
    catTasks.length === 0
      ? 'No tasks yet'
      : `${done} of ${catTasks.length} completed`;

  // Sort: undone first, then by priority (high > normal > low), done at bottom
  const order = { high: 0, normal: 1, low: 2 };
  const sorted = [...catTasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return order[a.priority] - order[b.priority];
  });

  if (sorted.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="emoji">${CATEGORY_ICONS[currentCat]}</div>
        <p>No tasks in this category yet.<br>Add one above!</p>
      </div>`;
    return;
  }

  list.innerHTML = sorted.map(task => `
    <li class="task-item ${task.done ? 'done' : ''}" data-id="${task.id}">
      <span class="priority-dot ${task.priority}"></span>
      <div class="task-checkbox" onclick="toggleTask(${task.id})"></div>
      <span class="task-text">${escapeHtml(task.text)}</span>
      <span class="task-date">${task.created}</span>
      <button class="delete-btn" onclick="deleteTask(${task.id})" title="Delete">🗑️</button>
    </li>
  `).join('');
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Tabs
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentCat = tab.dataset.cat;
    render();
  });
});

// Add task
document.getElementById('add-btn').addEventListener('click', () => {
  const input = document.getElementById('task-input');
  const priority = document.getElementById('priority-select').value;
  addTask(input.value, priority);
  input.value = '';
  input.focus();
});

document.getElementById('task-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('add-btn').click();
});

// Theme toggle
const themeBtn = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('theme') || 'dark';
if (savedTheme === 'light') { document.body.classList.add('light'); themeBtn.textContent = '☀️'; }

themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('light');
  const isLight = document.body.classList.contains('light');
  themeBtn.textContent = isLight ? '☀️' : '🌙';
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
});

// Service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}

render();
