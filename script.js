let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let constraints = JSON.parse(localStorage.getItem('constraints')) || {};
let activityLog = JSON.parse(localStorage.getItem('activityLog')) || [];

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initTasks();
    initConstraints();
    initStorage();
    updateOverview();
    updateAnalytics();
    displayActivityLog();
});

function initNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.section');
    const sectionTitle = document.getElementById('section-title');

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const sectionId = btn.dataset.section;
            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(sectionId).classList.add('active');
            
            const titles = {
                overview: 'Project Overview',
                tasks: 'Task Management',
                constraints: 'Project Constraints',
                analytics: 'Analytics Dashboard',
                storage: 'Data Storage'
            };
            sectionTitle.textContent = titles[sectionId];
        });
    });

    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('clearBtn').addEventListener('click', clearAllData);
}

function initTasks() {
    document.getElementById('addTaskBtn').addEventListener('click', addTask);
    
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterTasks(btn.dataset.filter);
        });
    });
    
    renderTasks();
}

function addTask() {
    const name = document.getElementById('taskName').value;
    const priority = document.getElementById('taskPriority').value;
    const deadline = document.getElementById('taskDeadline').value;
    
    if (!name) return alert('Please enter task name');
    
    const task = {
        id: Date.now(),
        name,
        priority,
        deadline,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    
    tasks.push(task);
    saveTasks();
    renderTasks();
    updateOverview();
    updateAnalytics();
    logActivity(`Added task: ${name}`);
    
    document.getElementById('taskName').value = '';
    document.getElementById('taskDeadline').value = '';
}

function renderTasks(filter = 'all') {
    const taskList = document.getElementById('taskList');
    const filteredTasks = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);
    
    taskList.innerHTML = filteredTasks.map(task => `
        <div class="task-item ${task.priority}">
            <div class="task-info">
                <h4>${task.name}</h4>
                <div class="task-meta">
                    <span>Priority: ${task.priority}</span>
                    <span>Status: ${task.status}</span>
                    <span>Deadline: ${task.deadline || 'N/A'}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="status-btn" onclick="cycleStatus(${task.id})">Change Status</button>
                <button class="delete-btn" onclick="deleteTask(${task.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function filterTasks(filter) {
    renderTasks(filter);
}

function cycleStatus(id) {
    const task = tasks.find(t => t.id === id);
    const statuses = ['pending', 'progress', 'completed'];
    const currentIndex = statuses.indexOf(task.status);
    task.status = statuses[(currentIndex + 1) % statuses.length];
    saveTasks();
    renderTasks();
    updateOverview();
    updateAnalytics();
    logActivity(`Updated task status: ${task.name}`);
}

function deleteTask(id) {
    const task = tasks.find(t => t.id === id);
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    updateOverview();
    updateAnalytics();
    logActivity(`Deleted task: ${task.name}`);
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function initConstraints() {
    document.getElementById('saveConstraints').addEventListener('click', saveConstraints);
    displayConstraints();
}

function saveConstraints() {
    constraints = {
        budget: parseFloat(document.getElementById('budgetInput').value) || 0,
        budgetSpent: parseFloat(document.getElementById('budgetSpent').value) || 0,
        startDate: document.getElementById('startDate').value,
        endDate: document.getElementById('endDate').value,
        teamSize: parseInt(document.getElementById('teamSize').value) || 0
    };
    
    localStorage.setItem('constraints', JSON.stringify(constraints));
    displayConstraints();
    updateOverview();
    updateAnalytics();
    logActivity('Updated project constraints');
}

function displayConstraints() {
    const info = document.getElementById('constraintInfo');
    if (!constraints.budget) {
        info.innerHTML = '<p>No constraints set yet.</p>';
        return;
    }
    
    const budgetPercent = ((constraints.budgetSpent / constraints.budget) * 100).toFixed(1);
    info.innerHTML = `
        <p><strong>Budget:</strong> $${constraints.budget.toLocaleString()} (Spent: $${constraints.budgetSpent.toLocaleString()} - ${budgetPercent}%)</p>
        <p><strong>Timeline:</strong> ${constraints.startDate} to ${constraints.endDate}</p>
        <p><strong>Team Size:</strong> ${constraints.teamSize} members</p>
    `;
}

function updateOverview() {
    document.getElementById('totalTasks').textContent = tasks.length;
    document.getElementById('completedTasks').textContent = tasks.filter(t => t.status === 'completed').length;
    document.getElementById('inProgressTasks').textContent = tasks.filter(t => t.status === 'progress').length;
    
    const budgetPercent = constraints.budget ? ((constraints.budgetSpent / constraints.budget) * 100).toFixed(0) : 0;
    document.getElementById('budgetUsed').textContent = budgetPercent + '%';
    
    drawCharts();
}

function drawCharts() {
    drawTaskChart();
    drawTimelineChart();
}

function drawTaskChart() {
    const canvas = document.getElementById('taskChart');
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = 200;
    
    const pending = tasks.filter(t => t.status === 'pending').length;
    const progress = tasks.filter(t => t.status === 'progress').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const total = tasks.length || 1;
    
    const colors = ['#daa520', '#cd853f', '#8b7355'];
    const data = [pending, progress, completed];
    const labels = ['Pending', 'In Progress', 'Completed'];
    
    let startAngle = 0;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 70;
    
    data.forEach((value, i) => {
        const sliceAngle = (value / total) * 2 * Math.PI;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.lineTo(centerX, centerY);
        ctx.fillStyle = colors[i];
        ctx.fill();
        startAngle += sliceAngle;
    });
}

function drawTimelineChart() {
    const canvas = document.getElementById('timelineChart');
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = 200;
    
    if (!constraints.startDate || !constraints.endDate) {
        ctx.fillStyle = '#d4c5a9';
        ctx.font = '14px Arial';
        ctx.fillText('Set timeline in Constraints', 20, 100);
        return;
    }
    
    const start = new Date(constraints.startDate);
    const end = new Date(constraints.endDate);
    const now = new Date();
    const total = end - start;
    const elapsed = now - start;
    const progress = Math.min(Math.max((elapsed / total) * 100, 0), 100);
    
    ctx.fillStyle = '#4a3f2a';
    ctx.fillRect(20, 80, canvas.width - 40, 40);
    
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(20, 80, ((canvas.width - 40) * progress) / 100, 40);
    
    ctx.fillStyle = '#e8dcc4';
    ctx.font = '16px Arial';
    ctx.fillText(`${progress.toFixed(1)}% Complete`, canvas.width / 2 - 60, 105);
}

function updateAnalytics() {
    updateProductivityScore();
    drawCompletionChart();
    drawPriorityChart();
    updateResourceUtilization();
}

function updateProductivityScore() {
    const completed = tasks.filter(t => t.status === 'completed').length;
    const total = tasks.length || 1;
    const score = Math.round((completed / total) * 100);
    document.getElementById('productivityScore').textContent = score;
}

function drawCompletionChart() {
    const canvas = document.getElementById('completionChart');
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = 200;
    
    const completed = tasks.filter(t => t.status === 'completed').length;
    const total = tasks.length || 1;
    const percent = (completed / total) * 100;
    
    ctx.fillStyle = '#4a3f2a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(0, canvas.height - (canvas.height * percent / 100), canvas.width, canvas.height * percent / 100);
    
    ctx.fillStyle = '#e8dcc4';
    ctx.font = '20px Arial';
    ctx.fillText(`${percent.toFixed(1)}%`, canvas.width / 2 - 30, canvas.height / 2);
}

function drawPriorityChart() {
    const canvas = document.getElementById('priorityChart');
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = 200;
    
    const high = tasks.filter(t => t.priority === 'high').length;
    const medium = tasks.filter(t => t.priority === 'medium').length;
    const low = tasks.filter(t => t.priority === 'low').length;
    const max = Math.max(high, medium, low, 1);
    
    const barWidth = canvas.width / 4;
    const colors = ['#a0522d', '#cd853f', '#daa520'];
    const data = [high, medium, low];
    const labels = ['High', 'Med', 'Low'];
    
    data.forEach((value, i) => {
        const height = (value / max) * 150;
        ctx.fillStyle = colors[i];
        ctx.fillRect(barWidth * i + 20, canvas.height - height - 30, barWidth - 30, height);
        
        ctx.fillStyle = '#d4c5a9';
        ctx.font = '12px Arial';
        ctx.fillText(labels[i], barWidth * i + 30, canvas.height - 10);
        ctx.fillText(value, barWidth * i + 40, canvas.height - height - 35);
    });
}

function updateResourceUtilization() {
    const budgetPercent = constraints.budget ? (constraints.budgetSpent / constraints.budget) * 100 : 0;
    document.getElementById('budgetProgress').style.width = Math.min(budgetPercent, 100) + '%';
    
    if (constraints.startDate && constraints.endDate) {
        const start = new Date(constraints.startDate);
        const end = new Date(constraints.endDate);
        const now = new Date();
        const total = end - start;
        const elapsed = now - start;
        const timePercent = Math.min(Math.max((elapsed / total) * 100, 0), 100);
        document.getElementById('timeProgress').style.width = timePercent + '%';
    }
    
    const completed = tasks.filter(t => t.status === 'completed').length;
    const teamPercent = tasks.length ? (completed / tasks.length) * 100 : 0;
    document.getElementById('teamProgress').style.width = teamPercent + '%';
}

function initStorage() {
    document.getElementById('backupBtn').addEventListener('click', backupData);
    document.getElementById('restoreBtn').addEventListener('click', () => {
        document.getElementById('fileInput').click();
    });
    document.getElementById('fileInput').addEventListener('change', restoreData);
    
    updateStorageInfo();
}

function updateStorageInfo() {
    const taskSize = new Blob([JSON.stringify(tasks)]).size;
    const constraintSize = new Blob([JSON.stringify(constraints)]).size;
    const totalSize = taskSize + constraintSize;
    
    document.getElementById('taskStorage').textContent = (taskSize / 1024).toFixed(2) + ' KB';
    document.getElementById('constraintStorage').textContent = (constraintSize / 1024).toFixed(2) + ' KB';
    document.getElementById('totalStorage').textContent = (totalSize / 1024).toFixed(2) + ' KB';
}

function backupData() {
    const data = {
        tasks,
        constraints,
        activityLog,
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pm-dashboard-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    logActivity('Data backed up successfully');
}

function restoreData(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            tasks = data.tasks || [];
            constraints = data.constraints || {};
            activityLog = data.activityLog || [];
            
            saveTasks();
            localStorage.setItem('constraints', JSON.stringify(constraints));
            localStorage.setItem('activityLog', JSON.stringify(activityLog));
            
            renderTasks();
            displayConstraints();
            updateOverview();
            updateAnalytics();
            displayActivityLog();
            updateStorageInfo();
            
            logActivity('Data restored successfully');
            alert('Data restored successfully!');
        } catch (err) {
            alert('Error restoring data: ' + err.message);
        }
    };
    reader.readAsText(file);
}

function exportData() {
    const data = {
        tasks,
        constraints,
        stats: {
            total: tasks.length,
            completed: tasks.filter(t => t.status === 'completed').length,
            inProgress: tasks.filter(t => t.status === 'progress').length,
            pending: tasks.filter(t => t.status === 'pending').length
        },
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pm-dashboard-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    logActivity('Data exported');
}

function clearAllData() {
    if (!confirm('Are you sure you want to clear all data? This cannot be undone.')) return;
    
    tasks = [];
    constraints = {};
    activityLog = [];
    
    localStorage.clear();
    
    renderTasks();
    displayConstraints();
    updateOverview();
    updateAnalytics();
    displayActivityLog();
    updateStorageInfo();
    
    alert('All data cleared!');
}

function logActivity(message) {
    const entry = {
        message,
        timestamp: new Date().toISOString()
    };
    
    activityLog.unshift(entry);
    if (activityLog.length > 50) activityLog = activityLog.slice(0, 50);
    
    localStorage.setItem('activityLog', JSON.stringify(activityLog));
    displayActivityLog();
    updateStorageInfo();
}

function displayActivityLog() {
    const logContainer = document.getElementById('activityLog');
    
    if (activityLog.length === 0) {
        logContainer.innerHTML = '<p>No activity yet.</p>';
        return;
    }
    
    logContainer.innerHTML = activityLog.map(entry => {
        const date = new Date(entry.timestamp);
        return `
            <div class="log-entry">
                <div>${entry.message}</div>
                <div class="time">${date.toLocaleString()}</div>
            </div>
        `;
    }).join('');
}
