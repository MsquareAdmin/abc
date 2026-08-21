// ===== DOM Elements =====
const authContainer = document.getElementById('auth-container');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const showSignupLink = document.getElementById('show-signup');
const showLoginLink = document.getElementById('show-login');
const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');
const logoutBtn = document.getElementById('logout-btn');
const userNameDisplay = document.getElementById('user-name');
const expenseForm = document.getElementById('expense-form');
const formSubmitBtn = document.getElementById('form-submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const transactionList = document.getElementById('transaction-list');
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const totalIncome = document.getElementById('total-income');
const totalExpense = document.getElementById('total-expense');
const totalBalance = document.getElementById('total-balance');
const categoryChart = document.getElementById('category-chart');
const chartLegend = document.getElementById('chart-legend');

let currentUser = null;
let editingId = null;

// ===== Auth =====
function getUsers() {
    return JSON.parse(localStorage.getItem('expense_users') || '[]');
}

function saveUsers(users) {
    localStorage.setItem('expense_users', JSON.stringify(users));
}

function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0;
    }
    return hash.toString();
}

showSignupLink.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    loginError.textContent = '';
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    signupForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    signupError.textContent = '';
});

signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;

    const users = getUsers();
    if (users.find(u => u.email === email)) {
        signupError.textContent = 'An account with this email already exists.';
        return;
    }

    users.push({ name, email, password: hashPassword(password) });
    saveUsers(users);

    currentUser = { name, email };
    localStorage.setItem('expense_current_user', JSON.stringify(currentUser));
    signupForm.reset();
    signupError.textContent = '';
    showDashboard();
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === hashPassword(password));

    if (!user) {
        loginError.textContent = 'Invalid email or password.';
        return;
    }

    currentUser = { name: user.name, email: user.email };
    localStorage.setItem('expense_current_user', JSON.stringify(currentUser));
    loginForm.reset();
    loginError.textContent = '';
    showDashboard();
});

logoutBtn.addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('expense_current_user');
    dashboard.classList.add('hidden');
    authContainer.classList.remove('hidden');
});

// ===== Dashboard =====
function showDashboard() {
    authContainer.classList.add('hidden');
    dashboard.classList.remove('hidden');
    userNameDisplay.textContent = `Hi, ${currentUser.name}`;
    document.getElementById('expense-date').valueAsDate = new Date();
    renderAll();
}

// ===== Transactions =====
function getTransactions() {
    return JSON.parse(localStorage.getItem(`expenses_${currentUser.email}`) || '[]');
}

function saveTransactions(transactions) {
    localStorage.setItem(`expenses_${currentUser.email}`, JSON.stringify(transactions));
}

expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = document.getElementById('expense-desc').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const type = document.getElementById('expense-type').value;
    const category = document.getElementById('expense-category').value;
    const date = document.getElementById('expense-date').value;

    const transactions = getTransactions();

    if (editingId) {
        const index = transactions.findIndex(t => t.id === editingId);
        if (index !== -1) {
            transactions[index] = { ...transactions[index], desc, amount, type, category, date };
        }
        editingId = null;
        formSubmitBtn.textContent = 'Add Transaction';
        cancelEditBtn.classList.add('hidden');
    } else {
        transactions.push({
            id: Date.now().toString(),
            desc,
            amount,
            type,
            category,
            date
        });
    }

    saveTransactions(transactions);
    expenseForm.reset();
    document.getElementById('expense-date').valueAsDate = new Date();
    renderAll();
});

cancelEditBtn.addEventListener('click', () => {
    editingId = null;
    formSubmitBtn.textContent = 'Add Transaction';
    cancelEditBtn.classList.add('hidden');
    expenseForm.reset();
    document.getElementById('expense-date').valueAsDate = new Date();
});

function editTransaction(id) {
    const transactions = getTransactions();
    const t = transactions.find(t => t.id === id);
    if (!t) return;

    document.getElementById('expense-desc').value = t.desc;
    document.getElementById('expense-amount').value = t.amount;
    document.getElementById('expense-type').value = t.type;
    document.getElementById('expense-category').value = t.category;
    document.getElementById('expense-date').value = t.date;

    editingId = id;
    formSubmitBtn.textContent = 'Update Transaction';
    cancelEditBtn.classList.remove('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteTransaction(id) {
    if (!confirm('Delete this transaction?')) return;
    const transactions = getTransactions().filter(t => t.id !== id);
    saveTransactions(transactions);
    renderAll();
}

// ===== Rendering =====
const categoryIcons = {
    Food: '🍔', Transport: '🚗', Shopping: '🛍️', Bills: '📄',
    Entertainment: '🎬', Health: '💊', Salary: '💰', Freelance: '💻', Other: '📌'
};

function renderTransactions() {
    const transactions = getTransactions();
    const typeFilter = filterType.value;
    const catFilter = filterCategory.value;

    let filtered = transactions;
    if (typeFilter !== 'all') filtered = filtered.filter(t => t.type === typeFilter);
    if (catFilter !== 'all') filtered = filtered.filter(t => t.category === catFilter);

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filtered.length === 0) {
        transactionList.innerHTML = '<p class="empty-state">No transactions found.</p>';
        return;
    }

    transactionList.innerHTML = filtered.map(t => `
        <div class="transaction-item">
            <div class="transaction-left">
                <div class="transaction-icon ${t.type === 'income' ? 'income-icon' : 'expense-icon'}">
                    ${categoryIcons[t.category] || '📌'}
                </div>
                <div class="transaction-info">
                    <h4>${escapeHtml(t.desc)}</h4>
                    <span>${t.category} &bull; ${formatDate(t.date)}</span>
                </div>
            </div>
            <div class="transaction-right">
                <span class="transaction-amount ${t.type === 'income' ? 'income-amount' : 'expense-amount'}">
                    ${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}
                </span>
                <div class="transaction-actions">
                    <button class="action-btn" onclick="editTransaction('${t.id}')" title="Edit">&#9998;</button>
                    <button class="action-btn" onclick="deleteTransaction('${t.id}')" title="Delete">&#10006;</button>
                </div>
            </div>
        </div>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function updateSummary() {
    const transactions = getTransactions();
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = income - expense;

    totalIncome.textContent = `$${income.toFixed(2)}`;
    totalExpense.textContent = `$${expense.toFixed(2)}`;
    totalBalance.textContent = `$${balance.toFixed(2)}`;
}

// ===== Pie Chart (Canvas) =====
const chartColors = [
    '#e74c3c', '#3498db', '#2ecc71', '#f39c12',
    '#9b59b6', '#1abc9c', '#e67e22', '#34495e', '#95a5a6'
];

function renderChart() {
    const transactions = getTransactions().filter(t => t.type === 'expense');
    const categoryTotals = {};

    transactions.forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const categories = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);
    const total = values.reduce((s, v) => s + v, 0);

    const ctx = categoryChart.getContext('2d');
    const size = Math.min(categoryChart.parentElement.clientWidth, 250);
    categoryChart.width = size;
    categoryChart.height = size;

    ctx.clearRect(0, 0, size, size);

    if (categories.length === 0) {
        ctx.fillStyle = '#dfe6e9';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b2bec3';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No expenses yet', size / 2, size / 2);
        chartLegend.innerHTML = '';
        return;
    }

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 10;
    let startAngle = -Math.PI / 2;

    categories.forEach((cat, i) => {
        const sliceAngle = (values[i] / total) * Math.PI * 2;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = chartColors[i % chartColors.length];
        ctx.fill();

        startAngle += sliceAngle;
    });

    // Donut hole
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Center text
    ctx.fillStyle = var_text();
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`$${total.toFixed(0)}`, cx, cy - 8);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#636e72';
    ctx.fillText('Total Spent', cx, cy + 12);

    // Legend
    chartLegend.innerHTML = categories.map((cat, i) => `
        <div class="legend-item">
            <span class="legend-dot" style="background:${chartColors[i % chartColors.length]}"></span>
            ${cat} ($${categoryTotals[cat].toFixed(0)})
        </div>
    `).join('');
}

function var_text() {
    return '#2d3436';
}

function renderAll() {
    updateSummary();
    renderTransactions();
    renderChart();
}

filterType.addEventListener('change', renderTransactions);
filterCategory.addEventListener('change', renderTransactions);

// ===== Init =====
(function init() {
    const saved = localStorage.getItem('expense_current_user');
    if (saved) {
        currentUser = JSON.parse(saved);
        showDashboard();
    }
})();
