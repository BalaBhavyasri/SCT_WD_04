// --- APPLICATION STATE (WITH LOCALSTORAGE) ---
let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [
    { id: 1, text: "Design UI for TaskFlow App 🎨", category: "Design", date: "2026-07-07", time: "11:30", priority: "High", completed: false, important: true },
    { id: 2, text: "Complete JavaScript Project 💻", category: "Development", date: "2026-07-06", time: "15:00", priority: "Medium", completed: true, important: false }
];

let currentFilter = 'all';
let searchQuery = '';

// --- DOM ELEMENTS ---
const tasksContainer = document.querySelector('.tasks-container');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = document.getElementById('search-input');

const customTaskText = document.getElementById('custom-task-text');
const customTaskPriority = document.getElementById('custom-task-priority');
const customTaskCategory = document.getElementById('custom-task-category');
const customTaskDatetime = document.getElementById('custom-task-datetime');
const submitTaskBtn = document.getElementById('submit-task-btn');

// --- INITIALIZE APP ---
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    updateMetrics();
    setupFilters();
    initPomodoro();
    startClock();

    // Live search event listener
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });
});

// --- RENDER APPLICATION METHOD ---
function renderTasks() {
    tasksContainer.innerHTML = '';

    const filtered = tasks.filter(task => {
        // Apply search matching
        if (searchQuery && !task.text.toLowerCase().includes(searchQuery)) return false;

        // Apply column filter rules
        if (currentFilter === 'today') {
            const todayStr = new Date().toISOString().split('T')[0];
            return task.date === todayStr;
        }
        if (currentFilter === 'important') return task.important;
        if (currentFilter === 'completed') return task.completed;
        return true;
    });

    if (filtered.length === 0) {
        tasksContainer.innerHTML = `<p style="text-align:center; color:#474d74; padding: 25px;">No matching tasks found.</p>`;
        return;
    }

    filtered.forEach(task => {
        const row = document.createElement('div');
        row.className = 'task-row';
        row.innerHTML = `
            <div class="task-left">
                <i class="fa-solid fa-grip-vertical drag-handle"></i>
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} onchange="toggleComplete(${task.id})">
                <span class="task-title ${task.completed ? 'line-through' : ''}">${task.text}</span>
                <span class="tag tag-${task.category.toLowerCase()}">${task.category}</span>
            </div>
            <div class="task-right">
                <div class="task-date-info">
                    <span><i class="fa-regular fa-calendar"></i> ${formatDate(task.date)}</span>
                    <span><i class="fa-regular fa-clock"></i> ${formatTime(task.time)}</span>
                </div>
                <span class="prio-badge prio-${task.priority.toLowerCase()}">${task.priority}</span>
                <div class="task-actions">
                    <i class="fa-solid fa-star" style="color: ${task.important ? '#f59e0b' : '#474d74'}" onclick="toggleImportant(${task.id})"></i>
                    <i class="fa-regular fa-trash-can" onclick="deleteTask(${task.id})"></i>
                </div>
            </div>
        `;
        tasksContainer.appendChild(row);
    });
}

// --- SUBMIT COMPONENT EVENT ---
submitTaskBtn.addEventListener('click', () => {
    const textValue = customTaskText.value.trim();
    if (!textValue) return alert("Task descriptions cannot be left empty!");

    let targetDate = new Date().toISOString().split('T')[0];
    let targetTime = "12:00";

    if (customTaskDatetime.value) {
        const [datePart, timePart] = customTaskDatetime.value.split('T');
        targetDate = datePart;
        targetTime = timePart;
    }

    const newTask = {
        id: Date.now(),
        text: textValue,
        category: customTaskCategory.value,
        date: targetDate,
        time: targetTime,
        priority: customTaskPriority.value,
        completed: false,
        important: false
    };

    tasks.push(newTask);
    saveData();

    // Form resets
    customTaskText.value = '';
    customTaskDatetime.value = '';
    customTaskPriority.value = 'Medium';
    customTaskCategory.value = 'Work';

    renderTasks();
    updateMetrics();
});

// --- CORE UTILITIES ---
function toggleComplete(id) {
    tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    saveData(); renderTasks(); updateMetrics();
}

function toggleImportant(id) {
    tasks = tasks.map(t => t.id === id ? { ...t, important: !t.important } : t);
    saveData(); renderTasks(); updateMetrics();
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveData(); renderTasks(); updateMetrics();
}

function saveData() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// --- TAB ROUTING UTILITY ---
function setupFilters() {
    filterTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            filterTabs.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.getAttribute('data-filter');
            renderTasks();
        });
    });
}

function filterTasks(target) {
    currentFilter = target;
    filterTabs.forEach(t => {
        t.classList.remove('active');
        if (t.getAttribute('data-filter') === target) t.classList.add('active');
    });
    renderTasks();
}

// --- REFRESH APP STATISTICAL LAYOUTS ---
function updateMetrics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const important = tasks.filter(t => t.important).length;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayCount = tasks.filter(t => t.date === todayStr).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Counter injection
    document.getElementById('metric-total').textContent = total;
    document.getElementById('metric-completed').textContent = completed;
    document.getElementById('metric-pending').textContent = pending;
    document.getElementById('metric-productivity').textContent = `${pct}%`;
    document.getElementById('goal-circle').textContent = `${pct}%`;
    
    // Sidebar badges
    document.getElementById('badge-all').textContent = total;
    document.getElementById('badge-today').textContent = todayCount;
    document.getElementById('badge-important').textContent = important;
    document.getElementById('badge-completed').textContent = completed;

    // Right analytics module updates
    document.getElementById('legend-completed').textContent = completed;
    document.getElementById('legend-pending').textContent = pending;
    document.querySelector('.inner-text').innerHTML = `${pct}%<br><small>Completed</small>`;
    
    const chart = document.querySelector('.donut-chart-placeholder');
    if (chart) chart.style.background = `conic-gradient(#10b981 0% ${pct}%, #20233d ${pct}% 100%)`;
}

// --- WIDGET CLOCK ---
function startClock() {
    const clock = document.getElementById('live-clock');
    setInterval(() => {
        const now = new Date();
        clock.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }, 1000);
}

// --- POMODORO LOGIC MODULE ---
function initPomodoro() {
    const btn = document.querySelector('.play-btn-wrapper');
    const display = document.querySelector('.timer-digits');
    let timer = null, isRunning = false, timeLeft = 25 * 60;

    btn.addEventListener('click', () => {
        if (isRunning) {
            clearInterval(timer);
            btn.innerHTML = '<i class="fa-solid fa-play"></i>';
        } else {
            timer = setInterval(() => {
                timeLeft--;
                let mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
                let secs = (timeLeft % 60).toString().padStart(2, '0');
                display.textContent = `${mins}:${secs}`;
                if (timeLeft <= 0) {
                    clearInterval(timer);
                    alert("Focus sprint complete! Time for a short break.");
                    timeLeft = 25 * 60; display.textContent = "25:00";
                    btn.innerHTML = '<i class="fa-solid fa-play"></i>';
                }
            }, 1000);
            btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        }
        isRunning = !isRunning;
    });
}

// --- DATESTAMP UTILS ---
function formatDate(dStr) {
    const opts = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dStr).toLocaleDateString('en-US', opts);
}

function formatTime(tStr) {
    const [h, m] = tStr.split(':');
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${(h % 12 || 12).toString().padStart(2, '0')}:${m} ${ampm}`;
}