const form = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const totalSpentEl = document.getElementById('total-spent');
const expenseCountEl = document.getElementById('expense-count');
const highestExpenseEl = document.getElementById('highest-expense');
const catFoodEl = document.getElementById('cat-food');
const catTransportEl = document.getElementById('cat-transport');
const catBillsEl = document.getElementById('cat-bills');
const clearAllBtn = document.getElementById('clear-all');

const STORAGE_KEY = getExpenseStorageKey();
let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY));
const currentUser = requireAuth();
if (!currentUser) {
  expenses = [];
} else if (!expenses || !Array.isArray(expenses) || !expenses.length) {
  expenses = Array.isArray(SAMPLE_EXPENSES) ? [...SAMPLE_EXPENSES] : [];
  saveExpenses();
}

function formatCurrency(value) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function getCategoryTotals(items) {
  return items.reduce((totals, item) => {
    const category = item.category || 'Other';
    totals[category] = (totals[category] || 0) + Number(item.amount);
    return totals;
  }, {});
}

function updateSummary() {
  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const highest = expenses.length ? Math.max(...expenses.map(item => Number(item.amount))) : 0;
  const totals = getCategoryTotals(expenses);

  totalSpentEl.textContent = formatCurrency(total);
  expenseCountEl.textContent = expenses.length;
  highestExpenseEl.textContent = formatCurrency(highest);
  catFoodEl.textContent = formatCurrency(totals.Food || 0);
  catTransportEl.textContent = formatCurrency(totals.Transport || 0);
  catBillsEl.textContent = formatCurrency(totals.Bills || 0);
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function createExpenseItem(item, index) {
  const wrapper = document.createElement('div');
  wrapper.className = 'expense-item';
  wrapper.innerHTML = `
    <span>${item.item}</span>
    <span class="category">${item.category}</span>
    <span>${item.date}</span>
    <span class="amount">${formatCurrency(item.amount)}</span>
    <button aria-label="Delete expense">×</button>
  `;

  wrapper.querySelector('button').addEventListener('click', () => {
    expenses.splice(index, 1);
    saveExpenses();
    renderExpenses();
  });

  return wrapper;
}

function renderExpenses() {
  expenseList.innerHTML = '';

  if (expenses.length === 0) {
    const placeholder = document.createElement('div');
    placeholder.className = 'expense-item';
    placeholder.innerHTML = `
      <span>No expenses added yet.</span>
      <span></span>
      <span></span>
      <span></span>
      <span></span>
    `;
    expenseList.appendChild(placeholder);
  } else {
    expenses.forEach((expense, index) => {
      expenseList.appendChild(createExpenseItem(expense, index));
    });
  }

  updateSummary();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const item = data.get('item').trim();
  const amount = Number(data.get('amount'));
  const category = data.get('category');
  const date = data.get('date');

  if (!item || !amount || !date) return;

  expenses.unshift({ item, amount, category, date });
  saveExpenses();
  renderExpenses();
  form.reset();
});

clearAllBtn.addEventListener('click', () => {
  if (!expenses.length) return;
  if (!confirm('Clear all expenses? This cannot be undone.')) return;
  expenses = [];
  saveExpenses();
  renderExpenses();
});

renderExpenses();
