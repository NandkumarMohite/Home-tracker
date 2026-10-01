const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let currentMonth = new Date().getMonth() + 1;
let currentYear = new Date().getFullYear();
let viewYear = new Date().getFullYear();
let categories = [];
let editAccessToken = sessionStorage.getItem('editAccessToken') || '';
let isEditUnlocked = false;

// Init
document.addEventListener('DOMContentLoaded', async () => {
  updateMonthDisplay();
  setupTabs();
  setupNavigation();
  setupEditAccess();
  setupExpenseForm();
  setupCategoryForm();
  setupTargets();
  setupIncomeForm();
  setupHistory();
  setupYearView();
  setupFamily();

  await refreshEditAccessStatus();
  loadCategories();
  loadDashboard();
});

function updateMonthDisplay() {
  document.getElementById('currentMonth').textContent = `${MONTHS[currentMonth - 1]} ${currentYear}`;
  const label = `${MONTHS[currentMonth - 1]} ${currentYear}`;
  const targetLabel = document.getElementById('targetMonthLabel');
  if (targetLabel) targetLabel.textContent = label;
  const expMonth = document.getElementById('expMonth');
  const expYear = document.getElementById('expYear');
  if (expMonth) expMonth.value = currentMonth;
  if (expYear) expYear.value = currentYear;
}

function setupNavigation() {
  document.getElementById('prevMonth').addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 1) { currentMonth = 12; currentYear--; }
    updateMonthDisplay();
    refreshAll();
  });
  document.getElementById('nextMonth').addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 12) { currentMonth = 1; currentYear++; }
    updateMonthDisplay();
    refreshAll();
  });
}

function refreshAll() {
  loadDashboard();
  loadRecentEntries();
  loadTargets();
  loadIncome();
  loadHistory();
  loadYearView();
}

function setupTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activateTab(tab.dataset.tab);
    });
  });
}

function activateTab(tabId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  const selectedTab = document.querySelector(`.tab[data-tab="${tabId}"]`);
  if (selectedTab) {
    selectedTab.classList.add('active');
    selectedTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  const selectedContent = document.getElementById(tabId);
  if (selectedContent) selectedContent.classList.add('active');

  if (tabId === 'add-expense') loadRecentEntries();
  if (tabId === 'targets') loadTargets();
  if (tabId === 'income') loadIncome();
  if (tabId === 'history') loadHistory();
  if (tabId === 'yearview') loadYearView();
  if (tabId === 'family') loadFamily();
}

// API helpers
async function api(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (editAccessToken) {
    headers['x-edit-token'] = editAccessToken;
  }

  const res = await fetch(url, {
    headers,
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function canEditOrPrompt() {
  if (isEditUnlocked) return true;
  showEditAccessMessage('Editing is locked. Enter key in Edit Access tab.', true);
  activateTab('edit-access');
  return false;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function updateEditProtectedUi() {
  document.querySelectorAll('.edit-protected, .btn-danger').forEach(el => {
    el.disabled = !isEditUnlocked;
  });

  const state = document.getElementById('editAccessState');
  if (state) {
    state.textContent = isEditUnlocked ? 'Unlocked' : 'Locked';
    state.classList.toggle('lock-state-unlocked', isEditUnlocked);
    state.classList.toggle('lock-state-locked', !isEditUnlocked);
  }

  const lockBtn = document.getElementById('lockEditingBtn');
  if (lockBtn) lockBtn.disabled = !isEditUnlocked;
}

function showEditAccessMessage(message, isError = false) {
  const msg = document.getElementById('editAccessMsg');
  if (!msg) return;
  msg.classList.remove('hidden');
  msg.textContent = message;
  msg.classList.toggle('error-msg', isError);
}

async function refreshEditAccessStatus() {
  if (!editAccessToken) {
    isEditUnlocked = false;
    updateEditProtectedUi();
    return;
  }

  try {
    const status = await api('/api/edit-access/status');
    isEditUnlocked = Boolean(status.allowed);
    if (!isEditUnlocked) {
      editAccessToken = '';
      sessionStorage.removeItem('editAccessToken');
    }
  } catch (err) {
    isEditUnlocked = false;
    editAccessToken = '';
    sessionStorage.removeItem('editAccessToken');
  }
  updateEditProtectedUi();
}

function setupEditAccess() {
  const form = document.getElementById('editAccessForm');
  const keyInput = document.getElementById('editKeyInput');
  const lockBtn = document.getElementById('lockEditingBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = keyInput.value.trim();
    if (!key) return;

    try {
      const result = await api('/api/edit-access/unlock', {
        method: 'POST',
        body: { key }
      });
      editAccessToken = result.token;
      sessionStorage.setItem('editAccessToken', editAccessToken);
      isEditUnlocked = true;
      updateEditProtectedUi();
      showEditAccessMessage('Editing unlocked for this browser session.');
      keyInput.value = '';
    } catch (err) {
      isEditUnlocked = false;
      showEditAccessMessage(err.message || 'Invalid key', true);
    }
  });

  lockBtn.addEventListener('click', async () => {
    try {
      if (editAccessToken) {
        await api('/api/edit-access/lock', { method: 'POST' });
      }
    } catch (err) {
      // Locking locally is enough even if API call fails.
    }

    editAccessToken = '';
    sessionStorage.removeItem('editAccessToken');
    isEditUnlocked = false;
    updateEditProtectedUi();
    showEditAccessMessage('Editing locked.');
  });
}

// Categories
async function loadCategories() {
  categories = await api('/api/categories');
  populateCategoryDropdowns();
}

function populateCategoryDropdowns() {
  const expSelect = document.getElementById('expCategory');
  const histSelect = document.getElementById('histCategory');
  const selectedCategory = expSelect.value;
  const selectedHistoryCategory = histSelect.value;
  expSelect.replaceChildren(new Option('-- Select Category --', ''));
  histSelect.replaceChildren(new Option('All Categories', ''));
  categories.forEach(cat => {
    expSelect.add(new Option(`${cat.name} (${cat.type})`, cat._id));
    histSelect.add(new Option(cat.name, cat._id));
  });
  expSelect.value = selectedCategory || '';
  histSelect.value = selectedHistoryCategory || '';
}

function setupCategoryForm() {
  document.getElementById('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!canEditOrPrompt()) return;

    const name = document.getElementById('categoryName').value.trim();
    const type = document.getElementById('categoryType').value;
    if (!name) return;

    const message = document.getElementById('categoryMessage');
    try {
      const category = await api('/api/categories', { method: 'POST', body: { name, type } });
      await loadCategories();
      document.getElementById('expCategory').value = category._id;
      document.getElementById('categoryForm').reset();
      message.textContent = `${category.name} added. You can now add an expense for it.`;
      message.classList.remove('hidden', 'error-msg');
      loadDashboard();
      if (document.getElementById('targets').classList.contains('active')) loadTargets();
    } catch (err) {
      message.textContent = err.message || 'Unable to add category';
      message.classList.remove('hidden');
      message.classList.add('error-msg');
    }
  });
}

// Dashboard
async function loadDashboard() {
  const data = await api(`/api/dashboard?month=${currentMonth}&year=${currentYear}`);
  const tbody = document.getElementById('dashboardBody');
  tbody.innerHTML = '';

  let totalActual = 0, totalTarget = 0, totalRemaining = 0;

  data.rows.forEach(row => {
    const remaining = row.target - row.actual;
    totalActual += row.actual;
    totalTarget += row.target;
    totalRemaining += remaining;

    let status = '';
    if (row.target === 0 && row.actual === 0) {
      status = '<span style="color:#666">—</span>';
    } else if (remaining < 0) {
      status = '<span class="status-over">⚠ Over</span>';
    } else if (remaining < row.target * 0.2) {
      status = '<span class="status-warn">⚡ Low</span>';
    } else {
      status = '<span class="status-ok">✓ OK</span>';
    }

    const remainClass = remaining < 0 ? 'amount-negative' : 'amount-positive';

    tbody.innerHTML += `<tr>
      <td data-label="Category">${escapeHtml(row.category.name)}</td>
      <td data-label="Type" style="color:#888;font-size:0.8rem">${row.category.type}</td>
      <td data-label="Actual (₹)">₹${row.actual.toLocaleString()}</td>
      <td data-label="Target (₹)">₹${row.target.toLocaleString()}</td>
      <td data-label="Remaining (₹)" class="${remainClass}">₹${remaining.toLocaleString()}</td>
      <td data-label="Status">${status}</td>
    </tr>`;
  });

  document.getElementById('totalActual').innerHTML = `<strong>₹${totalActual.toLocaleString()}</strong>`;
  document.getElementById('totalTargetFoot').innerHTML = `<strong>₹${totalTarget.toLocaleString()}</strong>`;
  document.getElementById('totalRemaining').innerHTML = `<strong>₹${totalRemaining.toLocaleString()}</strong>`;

  // Summary cards
  document.getElementById('summaryIncome').textContent = `₹${(data.summary.monthlyIncome || 0).toLocaleString()}`;
  document.getElementById('summaryExpenses').textContent = `₹${data.summary.totalExpenses.toLocaleString()}`;
  document.getElementById('summaryTarget').textContent = `₹${data.summary.totalTarget.toLocaleString()}`;
  document.getElementById('summarySavings').textContent = `₹${data.summary.totalSavings.toLocaleString()}`;
}

// Add Expense
function setupExpenseForm() {
  // Default month/year to current
  document.getElementById('expMonth').value = currentMonth;
  document.getElementById('expYear').value = currentYear;

  document.getElementById('expenseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const category = document.getElementById('expCategory').value;
    const amount = document.getElementById('expAmount').value;
    const note = document.getElementById('expNote').value;
    const month = parseInt(document.getElementById('expMonth').value);
    const year = parseInt(document.getElementById('expYear').value);

    if (!category || !amount) return;
    if (!canEditOrPrompt()) return;

    try {
      await api('/api/expenses', {
        method: 'POST',
        body: { category, amount, month, year, note }
      });

      document.getElementById('expAmount').value = '';
      document.getElementById('expNote').value = '';
      showSuccess('expSuccess');
      loadDashboard();
      loadRecentEntries();
    } catch (err) {
      showEditAccessMessage(err.message || 'Unable to add expense', true);
    }
  });
}

async function loadRecentEntries() {
  const expenses = await api(`/api/expenses?month=${currentMonth}&year=${currentYear}`);
  const container = document.getElementById('recentList');
  if (expenses.length === 0) {
    container.innerHTML = '<p style="color:#666">No expenses this month yet.</p>';
    return;
  }
  container.innerHTML = expenses.slice(0, 15).map(exp => `
    <div class="recent-item">
      <div>
        <div class="cat-name">${escapeHtml(exp.category?.name || 'Unknown')}</div>
        <div class="note">${exp.note || ''} • ${new Date(exp.date).toLocaleDateString()}</div>
      </div>
      <div class="amount">₹${exp.amount.toLocaleString()}</div>
    </div>
  `).join('');
}

// Targets
function setupTargets() {
  document.getElementById('saveTargets').addEventListener('click', saveTargets);
}

async function loadTargets() {
  const targets = await api(`/api/targets?month=${currentMonth}&year=${currentYear}`);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.category?._id] = t.amount; });

  const container = document.getElementById('targetsList');
  container.innerHTML = categories.map(cat => `
    <div class="target-row">
      <label>${escapeHtml(cat.name)}</label>
      <input type="number" data-cat="${cat._id}" value="${targetMap[cat._id] || 0}" min="0">
    </div>
  `).join('');
}

async function saveTargets() {
  if (!canEditOrPrompt()) return;

  const inputs = document.querySelectorAll('#targetsList input');
  const targets = [];
  inputs.forEach(input => {
    targets.push({ category: input.dataset.cat, amount: input.value || 0 });
  });

  try {
    await api('/api/targets/bulk', {
      method: 'POST',
      body: { targets, month: currentMonth, year: currentYear }
    });

    showSuccess('targetSuccess');
    loadDashboard();
  } catch (err) {
    showEditAccessMessage(err.message || 'Unable to save targets', true);
  }
}

// Income
function setupIncomeForm() {
  document.getElementById('incomeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!canEditOrPrompt()) return;

    try {
      await api('/api/income', {
        method: 'POST',
        body: {
          month: currentMonth,
          year: currentYear,
          expectedSalary: document.getElementById('incExpected').value,
          receivedSalary: document.getElementById('incReceived').value,
          handumar: document.getElementById('incHandumar').value,
          rajnandini: document.getElementById('incRajnandini').value,
          baba: document.getElementById('incBaba').value,
          papa: document.getElementById('incPapa').value,
          papaMoneyGiven: document.getElementById('incPapaGiven').value,
          notes: document.getElementById('incNotes').value
        }
      });
      showSuccess('incomeSuccess');
      loadDashboard();
    } catch (err) {
      showEditAccessMessage(err.message || 'Unable to save income', true);
    }
  });
}

async function loadIncome() {
  const data = await api(`/api/income?month=${currentMonth}&year=${currentYear}`);
  if (data.length > 0) {
    const inc = data[0];
    document.getElementById('incExpected').value = inc.expectedSalary || 79000;
    document.getElementById('incReceived').value = inc.receivedSalary || '';
    document.getElementById('incHandumar').value = inc.handumar || 0;
    document.getElementById('incRajnandini').value = inc.rajnandini || 0;
    document.getElementById('incBaba').value = inc.baba || 0;
    document.getElementById('incPapa').value = inc.papa || 0;
    document.getElementById('incPapaGiven').value = inc.papaMoneyGiven || 0;
    document.getElementById('incNotes').value = inc.notes || '';
  } else {
    document.getElementById('incReceived').value = '';
    document.getElementById('incHandumar').value = 0;
    document.getElementById('incRajnandini').value = 0;
    document.getElementById('incBaba').value = 0;
    document.getElementById('incPapa').value = 0;
    document.getElementById('incPapaGiven').value = 0;
    document.getElementById('incNotes').value = '';
  }
}

// History
function setupHistory() {
  document.getElementById('histCategory').addEventListener('change', loadHistory);
  document.getElementById('histMonthFilter').addEventListener('change', loadHistory);
}

async function loadHistory() {
  const catFilter = document.getElementById('histCategory').value;
  const monthFilter = document.getElementById('histMonthFilter').value;
  const month = monthFilter || '';
  let url = `/api/expenses?year=${currentYear}`;
  if (month) url += `&month=${month}`;
  if (catFilter) url += `&category=${catFilter}`;
  const expenses = await api(url);

  const tbody = document.getElementById('historyBody');
  if (expenses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#666">No entries found</td></tr>';
    document.getElementById('historySummary').innerHTML = '';
    return;
  }
  tbody.innerHTML = expenses.map(exp => `
    <tr>
      <td data-label="Date">${new Date(exp.date).toLocaleDateString()}</td>
      <td data-label="Category">${escapeHtml(exp.category?.name || 'Unknown')}</td>
      <td data-label="Amount (₹)">₹${exp.amount.toLocaleString()}</td>
      <td data-label="Note" style="color:#888">${exp.note || '—'}</td>
      <td data-label="Action"><button class="btn-danger" onclick="deleteExpense('${exp._id}')" ${isEditUnlocked ? '' : 'disabled'}>Delete</button></td>
    </tr>
  `).join('');

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  document.getElementById('historySummary').innerHTML = 
    `<strong>${expenses.length}</strong> entries | Total: <strong>₹${total.toLocaleString()}</strong>`;
  updateEditProtectedUi();
}

async function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  if (!canEditOrPrompt()) return;

  try {
    await api(`/api/expenses/${id}`, { method: 'DELETE' });
    loadHistory();
    loadDashboard();
    loadRecentEntries();
    loadYearView();
  } catch (err) {
    showEditAccessMessage(err.message || 'Unable to delete expense', true);
  }
}

// Year View
function setupYearView() {
  document.getElementById('prevYear').addEventListener('click', () => {
    viewYear--;
    document.getElementById('yearLabel').textContent = viewYear;
    loadYearView();
  });
  document.getElementById('nextYear').addEventListener('click', () => {
    viewYear++;
    document.getElementById('yearLabel').textContent = viewYear;
    loadYearView();
  });
}

async function loadYearView() {
  const data = await api(`/api/yearview?year=${viewYear}`);
  const now = new Date();
  const thisMonth = (viewYear === now.getFullYear()) ? now.getMonth() + 1 : 0;

  // Header
  const thead = document.getElementById('yearHead');
  thead.innerHTML = `<tr>
    <th>Category</th>
    ${MONTHS.map((m, i) => `<th class="${i + 1 === thisMonth ? 'month-col-current' : ''}">${m}</th>`).join('')}
    <th class="total-col">Year Total</th>
    <th>Target</th>
  </tr>`;

  // Body
  const tbody = document.getElementById('yearBody');
  tbody.innerHTML = data.rows.map(row => {
    const currentTarget = row.months[thisMonth || currentMonth]?.target || 0;
    return `<tr>
      <td>${escapeHtml(row.category.name)}</td>
      ${MONTHS.map((_, i) => {
        const m = i + 1;
        const val = row.months[m]?.actual || 0;
        const isCurrent = m === thisMonth;
        return `<td class="${isCurrent ? 'month-col-current' : ''}" style="${val > 0 ? '' : 'color:#444'}">${val > 0 ? '₹' + val.toLocaleString() : '—'}</td>`;
      }).join('')}
      <td class="total-col">₹${row.yearTotal.toLocaleString()}</td>
      <td>₹${currentTarget.toLocaleString()}</td>
    </tr>`;
  }).join('');

  // Footer - totals
  const tfoot = document.getElementById('yearFoot');
  const incomeRow = MONTHS.map((_, i) => {
    const m = i + 1;
    const inc = data.monthlyIncomes[m] || 0;
    return `<td class="${m === thisMonth ? 'month-col-current' : ''}">${inc > 0 ? '₹' + inc.toLocaleString() : '—'}</td>`;
  }).join('');

  const expRow = MONTHS.map((_, i) => {
    const m = i + 1;
    const exp = data.monthlyTotals[m] || 0;
    return `<td class="${m === thisMonth ? 'month-col-current' : ''}" style="color:#f44336">₹${exp.toLocaleString()}</td>`;
  }).join('');

  const savRow = MONTHS.map((_, i) => {
    const m = i + 1;
    const sav = data.monthlySavings[m] || 0;
    const color = sav >= 0 ? '#4caf50' : '#f44336';
    return `<td class="${m === thisMonth ? 'month-col-current' : ''}" style="color:${color}">₹${sav.toLocaleString()}</td>`;
  }).join('');

  tfoot.innerHTML = `
    <tr><td><strong>INCOME</strong></td>${incomeRow}<td class="total-col">₹${data.summary.yearTotalIncome.toLocaleString()}</td><td></td></tr>
    <tr><td><strong>EXPENSES</strong></td>${expRow}<td class="total-col" style="color:#f44336">₹${data.summary.yearTotalExpenses.toLocaleString()}</td><td></td></tr>
    <tr><td><strong>SAVINGS</strong></td>${savRow}<td class="total-col" style="color:${data.summary.yearTotalSavings >= 0 ? '#4caf50' : '#f44336'}">₹${data.summary.yearTotalSavings.toLocaleString()}</td><td></td></tr>
  `;
}

// Family (Baba/Papa) tracker
async function loadFamily() {
  const data = await api(`/api/income?year=${currentYear}`);
  const dashboard = await api(`/api/yearview?year=${currentYear}`);
  const tbody = document.getElementById('familyBody');
  let totalBaba = 0, totalPapa = 0, totalPapaGiven = 0, totalSavings = 0, totalNet = 0;

  const rows = data.sort((a, b) => a.month - b.month).map(inc => {
    const baba = inc.baba || 0;
    const papa = inc.papa || 0;
    const papaGiven = inc.papaMoneyGiven || 0;
    const net = baba + papa - papaGiven;
    const savings = dashboard.monthlySavings?.[inc.month] || 0;
    const match = net === savings;
    totalBaba += baba;
    totalPapa += papa;
    totalPapaGiven += papaGiven;
    totalNet += net;
    totalSavings += savings;
    return `<tr>
      <td data-label="Month">${MONTHS[inc.month - 1]} ${inc.year}</td>
      <td data-label="Baba (₹)">${baba > 0 ? '₹' + baba.toLocaleString() : '—'}</td>
      <td data-label="Papa (₹)">${papa > 0 ? '₹' + papa.toLocaleString() : '—'}</td>
      <td data-label="Papa Given Back (₹)">${papaGiven > 0 ? '₹' + papaGiven.toLocaleString() : '—'}</td>
      <td data-label="Net (B+P-PG)">₹${net.toLocaleString()}</td>
      <td data-label="Total Savings">₹${savings.toLocaleString()}</td>
      <td data-label="Match?">${match ? '<span class="status-ok">✓ Yes</span>' : `<span class="status-warn">✗ ${(net - savings) > 0 ? '+' : ''}₹${(net - savings).toLocaleString()}</span>`}</td>
    </tr>`;
  });

  tbody.innerHTML = rows.join('') || '<tr><td colspan="7" style="text-align:center;color:#666">No data</td></tr>';
  document.getElementById('totalBaba').textContent = `₹${totalBaba.toLocaleString()}`;
  document.getElementById('totalPapa').textContent = `₹${totalPapa.toLocaleString()}`;
  document.getElementById('totalPapaGiven').textContent = `₹${totalPapaGiven.toLocaleString()}`;
  document.getElementById('familyBabaTotal').innerHTML = `<strong>₹${totalBaba.toLocaleString()}</strong>`;
  document.getElementById('familyPapaTotal').innerHTML = `<strong>₹${totalPapa.toLocaleString()}</strong>`;
  document.getElementById('familyPapaGivenTotal').innerHTML = `<strong>₹${totalPapaGiven.toLocaleString()}</strong>`;
  document.getElementById('familyNetTotal').innerHTML = `<strong>₹${totalNet.toLocaleString()}</strong>`;
  document.getElementById('familySavingsTotal').innerHTML = `<strong>₹${totalSavings.toLocaleString()}</strong>`;
  const yearMatch = totalNet === totalSavings;
  document.getElementById('familyMatchTotal').innerHTML = yearMatch
    ? '<span class="status-ok">✓ Yes</span>'
    : `<span class="status-warn">✗ Diff: ₹${(totalNet - totalSavings).toLocaleString()}</span>`;
}

// Give money to Baba/Papa
function setupFamily() {
  document.getElementById('giveMoneyBtn').addEventListener('click', async () => {
    const to = document.getElementById('giveTo').value;
    const amount = parseInt(document.getElementById('giveAmount').value);
    if (!amount || amount <= 0) return;
    if (!canEditOrPrompt()) return;

    try {
      // Get current month's income record or create one
      const existing = await api(`/api/income?month=${currentMonth}&year=${currentYear}`);
      const body = { month: currentMonth, year: currentYear };
      if (existing.length > 0) {
        const inc = existing[0];
        body.expectedSalary = inc.expectedSalary;
        body.receivedSalary = inc.receivedSalary;
        body.handumar = inc.handumar;
        body.rajnandini = inc.rajnandini;
        body.baba = inc.baba || 0;
        body.papa = inc.papa || 0;
        body.papaMoneyGiven = inc.papaMoneyGiven || 0;
        body.notes = inc.notes;
      }
      body[to] = (body[to] || 0) + amount;

      await api('/api/income', { method: 'POST', body });
      document.getElementById('giveAmount').value = '';
      showSuccess('giveSuccess');
      loadFamily();
      loadDashboard();
    } catch (err) {
      showEditAccessMessage(err.message || 'Unable to record family money', true);
    }
  });
}

// Utility
function showSuccess(id) {
  const el = document.getElementById(id);
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}
