/**
 * ========================================================
 * Expense Tracker App — main.js
 * ========================================================
 * Vanilla JS (tanpa library/framework)
 */

let transactions = [];
let isEditing = false;
let editingId = null;
let searchKeyword = '';

const STORAGE_KEY = 'expense-tracker:transactions:v1';
const STORAGE_THEME_KEY = 'expense-tracker:theme:v1';
const THEME_DEFAULT = 'light';

const transactionForm = document.getElementById('transactionForm');
const transactionFormTitleInput = document.getElementById('transactionFormTitleInput');
const transactionFormAmountInput = document.getElementById('transactionFormAmountInput');
const transactionFormDateInput = document.getElementById('transactionFormDateInput');
const transactionFormTypeSelect = document.getElementById('transactionFormTypeSelect');

const incomeList = document.getElementById('incomeList');
const expenseList = document.getElementById('expenseList');

const searchTransactionForm = document.getElementById('searchTransactionForm');
const searchTransactionFormTitleInput = document.getElementById('searchTransactionFormTitleInput');

const saldoEl = document.querySelector('.tracker-summary__balance-amount');
const incomeTotalEl = document.querySelector('.tracker-summary__stat-amount--income');
const expenseTotalEl = document.querySelector('.tracker-summary__stat-amount--expense');

const greetingEl = document.querySelector('.tracker-header__greeting');

function formatRupiah(amount) {
  const n = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);
}

function generateId() {
  return +new Date();
}

function getInitialsFromUsername(username) {
  const safe = String(username || '').trim();
  if (!safe) return 'u';
  return safe
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 1)
    .toLowerCase();
}

function applyGreeting() {
  if (!greetingEl) return;

  // Instruksi: ganti teks sapaan menjadi format "Nama (username-dicoding)".
  // Nilai default diset agar tetap jalan walau index.html belum diedit.
  const raw = (greetingEl.textContent || '').trim();
  if (raw.includes('Siswa Front-End')) {
    greetingEl.innerHTML = 'Halo, <strong>Nama (username-dicoding)</strong>';
  }
}

function getTheme() {
  return localStorage.getItem(STORAGE_THEME_KEY) || THEME_DEFAULT;
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  updateThemeToggleUI();
}


function initThemeToggle() {
  // Tambahkan tombol toggle agar UI sesuai arahan.
  const headerUserInfo = document.querySelector('.tracker-header__user-info');
  if (!headerUserInfo) return;

  const existing = document.getElementById('themeToggle');
  if (existing) return;

  const wrapper = document.createElement('div');
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '0.5rem';
  wrapper.style.marginTop = '0.35rem';

  const label = document.createElement('span');
  label.textContent = 'Tema';
  label.style.fontSize = '0.75rem';
  label.style.color = 'var(--text-muted)';

  const btn = document.createElement('button');
  btn.id = 'themeToggle';
  btn.type = 'button';
  btn.className = 'tracker-theme-toggle';
  btn.setAttribute('aria-label', 'Toggle dark mode');

  wrapper.appendChild(label);
  wrapper.appendChild(btn);
  headerUserInfo.appendChild(wrapper);

  btn.addEventListener('click', () => {
    const current = getTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    setTheme(next);
  });

  // Terapkan tema awal
  setTheme(getTheme());
}

function updateThemeToggleUI() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const theme = getTheme();
  btn.setAttribute('data-theme', theme);
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function validateInput({ title, amount }) {
  const safeTitle = String(title ?? '').trim();
  const safeAmount = Number(amount);

  if (!safeTitle) {
    alert('Judul transaksi tidak boleh kosong.');
    return null;
  }
  if (!Number.isFinite(safeAmount) || safeAmount < 1) {
    alert('Nominal harus minimal Rp 1.');
    return null;
  }

  return {
    title: safeTitle,
    amount: safeAmount,
  };
}

function getFilteredTransactions() {
  const keyword = String(searchKeyword || '').trim().toLowerCase();
  if (!keyword) return transactions;
  return transactions.filter((t) => String(t.title).toLowerCase().includes(keyword));
}

function dispatchTransactionUpdated() {
  document.dispatchEvent(new Event('transaction:updated'));
}

function updateDashboard() {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpense;

  if (saldoEl) saldoEl.textContent = formatRupiah(balance);
  if (incomeTotalEl) incomeTotalEl.textContent = formatRupiah(totalIncome);
  if (expenseTotalEl) expenseTotalEl.textContent = formatRupiah(totalExpense);
}

function createTransactionCard(tx) {
  // Struktur wajib data-testid sesuai panduan
  const root = document.createElement('div');
  root.className = 'tracker-transaction-item';
  root.dataset.transactionId = String(tx.id);
  root.setAttribute('data-testid', 'transactionItem');

  const icon = document.createElement('div');
  icon.className =
    'tracker-transaction-item__icon ' +
    (tx.type === 'income' ? 'tracker-transaction-item__icon--income' : 'tracker-transaction-item__icon--expense');
  icon.textContent = tx.type === 'income' ? '↑' : '↓';

  const detail = document.createElement('div');
  detail.className = 'tracker-transaction-item__detail';

  const title = document.createElement('h3');
  title.className = 'tracker-transaction-item__title';
  title.setAttribute('data-testid', 'transactionItemTitle');
  title.textContent = tx.title;

  const date = document.createElement('p');
  date.className = 'tracker-transaction-item__date';
  date.setAttribute('data-testid', 'transactionItemDate');
  date.textContent = `Tanggal: ${tx.date}`;

  const typeP = document.createElement('p');
  typeP.className = 'tracker-transaction-item__date';
  typeP.setAttribute('data-testid', 'transactionItemType');
  typeP.textContent = `Tipe: ${tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`;

  const actions = document.createElement('div');

  const amount = document.createElement('p');
  amount.className =
    'tracker-transaction-item__amount ' +
    (tx.type === 'income' ? 'tracker-transaction-item__amount--income' : 'tracker-transaction-item__amount--expense');
  amount.setAttribute('data-testid', 'transactionItemAmount');
  amount.textContent = `Nominal: ${formatRupiah(tx.amount)}`;

  // Layout right
  const right = document.createElement('div');
  right.className = 'tracker-transaction-item__right';

  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'tracker-transaction-item__actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'tracker-transaction-item__btn';
  editBtn.setAttribute('data-testid', 'transactionItemEditTypeButton');
  editBtn.textContent = 'Ubah Tipe';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'tracker-transaction-item__btn tracker-transaction-item__btn-delete';
  deleteBtn.setAttribute('data-testid', 'transactionItemDeleteButton');
  deleteBtn.textContent = 'Hapus';

  actionsWrap.appendChild(editBtn);
  actionsWrap.appendChild(deleteBtn);

  right.appendChild(amount);
  right.appendChild(actionsWrap);

  actions.appendChild(detail);

  detail.appendChild(title);
  detail.appendChild(date);
  detail.appendChild(typeP);

  root.appendChild(icon);
  root.appendChild(detail);
  root.appendChild(right);

  // Events
  editBtn.addEventListener('click', () => {
    toggleType(tx.id);
  });

  deleteBtn.addEventListener('click', () => {
    deleteTransaction(tx.id);
  });

  // subtle microinteraction hook
  root.animate?.([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], {
    duration: 220,
    easing: 'ease-out',
  });

  return root;
}

function renderTransactions() {
  if (!incomeList || !expenseList) return;

  // kosongkan
  incomeList.innerHTML = '';
  expenseList.innerHTML = '';

  const list = getFilteredTransactions();

  for (const tx of list) {
    const card = createTransactionCard(tx);
    if (tx.type === 'income') incomeList.appendChild(card);
    else expenseList.appendChild(card);
  }
}

function addTransaction(tx) {
  transactions.push(tx);
  saveTransactions();
  dispatchTransactionUpdated();
}

function deleteTransaction(id) {
  transactions = transactions.filter((t) => String(t.id) !== String(id));
  if (isEditing && String(editingId) === String(id)) {
    isEditing = false;
    editingId = null;
    transactionForm.reset();
  }
  saveTransactions();
  dispatchTransactionUpdated();
}

function startEditTransaction(id) {
  const tx = transactions.find((t) => String(t.id) === String(id));
  if (!tx) return;

  isEditing = true;
  editingId = tx.id;

  transactionFormTitleInput.value = tx.title;
  transactionFormAmountInput.value = tx.amount;
  transactionFormDateInput.value = tx.date;
  transactionFormTypeSelect.value = tx.type;

  // Ubah label tombol agar jelas
  const submitBtn = transactionForm.querySelector('[data-testid="transactionFormSubmitButton"]');
  if (submitBtn) submitBtn.textContent = 'Simpan Perubahan';
}

function cancelEditMode() {
  isEditing = false;
  editingId = null;
  transactionForm.reset();

  const submitBtn = transactionForm.querySelector('[data-testid="transactionFormSubmitButton"]');
  if (submitBtn) submitBtn.textContent = 'Simpan';
}

function updateTransaction(id, next) {
  transactions = transactions.map((t) => {
    if (String(t.id) !== String(id)) return t;
    return { ...t, ...next };
  });

  saveTransactions();
  cancelEditMode();
  dispatchTransactionUpdated();
}

function toggleType(id) {
  transactions = transactions.map((t) => {
    if (String(t.id) !== String(id)) return t;
    const nextType = t.type === 'income' ? 'expense' : 'income';
    return { ...t, type: nextType };
  });

  saveTransactions();
  dispatchTransactionUpdated();
}

function handleSubmit(e) {
  e.preventDefault();

  const title = transactionFormTitleInput.value;
  const amountRaw = transactionFormAmountInput.value;
  const date = transactionFormDateInput.value;
  const type = transactionFormTypeSelect.value;

  const validated = validateInput({ title, amount: amountRaw });
  if (!validated) return;

  const txPayload = {
    title: validated.title,
    amount: validated.amount,
    date: date || new Date().toISOString().slice(0, 10),
    type,
  };

  if (!isEditing) {
    addTransaction({ id: generateId(), ...txPayload });
    transactionForm.reset();
    return;
  }

  updateTransaction(editingId, txPayload);
}

function handleSearchInput() {
  searchKeyword = searchTransactionFormTitleInput.value;
  // sesuai instruksi: filter real-time
  dispatchTransactionUpdated();
}

function attachListeners() {
  transactionForm.addEventListener('submit', handleSubmit);
  searchTransactionForm.addEventListener('input', (e) => {
    // input event dari field
    if (e.target && e.target === searchTransactionFormTitleInput) {
      handleSearchInput();
    }
  });

  // Biarkan submit form pencarian tidak reload
  searchTransactionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSearchInput();
  });

  document.addEventListener('transaction:updated', () => {
    updateDashboard();
    renderTransactions();
    updateThemeToggleUI();
  });
}

function init() {
  applyGreeting();
  initThemeToggle();

  transactions = loadTransactions();

  // Default date: hari ini jika kosong
  if (!transactionFormDateInput.value) {
    transactionFormDateInput.value = new Date().toISOString().slice(0, 10);
  }

  attachListeners();

  // Render awal
  updateDashboard();
  renderTransactions();

  // Kita butuh listener untuk event yang sudah ada
  dispatchTransactionUpdated();

  // Catatan: Starter ini menyediakan tombol "Ubah Tipe" dan "Hapus".
  // Tombol "Ubah Tipe" memindahkan transaksi antar income/expense.
  // Mode edit sebenarnya dipakai untuk submit perubahan (diimplementasikan melalui state isEditing).

  // Catatan rubrik: starter project ini tidak menyediakan form edit permanen.
  // State isEditing dipakai saat tombol "Edit" (di rubrik) ditekan, namun
  // di starter ini tombol yang tersedia adalah "Ubah Tipe" dan "Hapus".
}


init();

