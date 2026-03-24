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
let swipeState = {};

function saveTasks() {
  localStorage.setItem('house-tasks', JSON.stringify(tasks));
}

function addTask(text, priority, dueDate) {
  if (!text.trim()) return;
  tasks.push({
    id: Date.now(),
    text: text.trim(),
    category: currentCat,
    priority,
    done: false,
    dueDate: dueDate || null,
    created: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();

  // Check if all tasks in category are done — trigger fireworks
  const catTasks = tasks.filter(t => t.category === currentCat);
  if (catTasks.length > 0 && catTasks.every(t => t.done)) {
    launchFireworks();
  }

  render();
}

function deleteTask(id) {
  const el = document.querySelector(`.task-item[data-id="${id}"]`);
  if (el) {
    el.style.transition = 'opacity 0.2s, transform 0.2s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(100%)';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
    }, 200);
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }
}

function getDueDateLabel(dueDate) {
  if (!dueDate) return '';
  const due = new Date(dueDate + 'T00:00:00');
  const today = new Date();
  today.setHours(0,0,0,0);
  const diff = Math.round((due - today) / (1000 * 60 * 60 * 24));

  if (diff < 0) return `<span class="due overdue">⚠ ${Math.abs(diff)}d overdue</span>`;
  if (diff === 0) return `<span class="due today">Due today</span>`;
  if (diff === 1) return `<span class="due soon">Due tomorrow</span>`;
  if (diff <= 7) return `<span class="due soon">Due in ${diff}d</span>`;
  return `<span class="due">${due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>`;
}

function render() {
  const list = document.getElementById('task-list');
  const catTasks = tasks.filter(t => t.category === currentCat);
  const done = catTasks.filter(t => t.done).length;

  // Progress bar
  const pct = catTasks.length === 0 ? 0 : Math.round((done / catTasks.length) * 100);
  document.getElementById('progress-bar-fill').style.width = pct + '%';
  document.getElementById('stats-text').textContent =
    catTasks.length === 0 ? 'No tasks yet' : `${done} of ${catTasks.length} completed — ${pct}%`;

  // Sort: undone first by priority, done at bottom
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
      <div class="swipe-delete-bg">🗑️ Delete</div>
      <div class="task-inner">
        <span class="priority-dot ${task.priority}"></span>
        <div class="task-checkbox" onclick="toggleTask(${task.id})"></div>
        <div class="task-body">
          <span class="task-text">${escapeHtml(task.text)}</span>
          <div class="task-meta">
            <span class="task-date">${task.created}</span>
            ${getDueDateLabel(task.dueDate)}
          </div>
        </div>
        <button class="delete-btn" onclick="deleteTask(${task.id})" title="Delete">🗑️</button>
      </div>
    </li>
  `).join('');

  // Attach swipe listeners
  document.querySelectorAll('.task-item').forEach(el => attachSwipe(el));
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Swipe to delete
function attachSwipe(el) {
  const inner = el.querySelector('.task-inner');
  const id = parseInt(el.dataset.id);
  let startX = 0, currentX = 0, dragging = false;

  el.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
    dragging = true;
    inner.style.transition = 'none';
  }, { passive: true });

  el.addEventListener('touchmove', e => {
    if (!dragging) return;
    currentX = e.touches[0].clientX - startX;
    if (currentX < 0) {
      inner.style.transform = `translateX(${Math.max(currentX, -100)}px)`;
    }
  }, { passive: true });

  el.addEventListener('touchend', () => {
    dragging = false;
    inner.style.transition = 'transform 0.25s ease';
    if (currentX < -60) {
      inner.style.transform = 'translateX(-100%)';
      el.style.opacity = '0';
      setTimeout(() => deleteTask(id), 250);
    } else {
      inner.style.transform = 'translateX(0)';
    }
    currentX = 0;
  });
}

// Fireworks
function launchFireworks() {
  const canvas = document.getElementById('fireworks-canvas');
  canvas.style.display = 'block';
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#e94560','#4ecca3','#f7c59f','#ffe66d','#a8dadc','#c77dff','#ff9f1c'];

  for (let f = 0; f < 6; f++) {
    setTimeout(() => {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height * 0.6;
      for (let i = 0; i < 60; i++) {
        const angle = (Math.PI * 2 / 60) * i;
        const speed = 2 + Math.random() * 5;
        particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 3 + Math.random() * 3
        });
      }
    }, f * 300);
  }

  let frame;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.alpha -= 0.012;
      ctx.globalAlpha = Math.max(p.alpha, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    if (particles.some(p => p.alpha > 0)) {
      frame = requestAnimationFrame(animate);
    } else {
      canvas.style.display = 'none';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  animate();

  // Auto hide after 4s just in case
  setTimeout(() => {
    cancelAnimationFrame(frame);
    canvas.style.display = 'none';
  }, 4000);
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
  const dueDate = document.getElementById('due-date').value;
  addTask(input.value, priority, dueDate);
  input.value = '';
  document.getElementById('due-date').value = '';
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
