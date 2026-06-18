const dailyReportEl = document.getElementById('daily-report');
const reportTotalEl = document.getElementById('report-total');
const reportAverageEl = document.getElementById('report-average');
const reportTopCategoryEl = document.getElementById('report-top-category');
const reportMonthEl = document.getElementById('report-month');

const STORAGE_KEY = getExpenseStorageKey();
let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY));
const currentUser = requireAuth();
if (!currentUser) {
  expenses = [];
} else if (!expenses || !Array.isArray(expenses) || !expenses.length) {
  expenses = Array.isArray(SAMPLE_EXPENSES) ? [...SAMPLE_EXPENSES] : [];
}

function formatCurrency(value) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function formatMonth(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

function groupByDate(items) {
  return items.reduce((record, item) => {
    const key = item.date;
    if (!record[key]) {
      record[key] = { total: 0, count: 0 };
    }
    record[key].total += Number(item.amount);
    record[key].count += 1;
    return record;
  }, {});
}

function getTopCategory(items) {
  const totals = items.reduce((record, item) => {
    const category = item.category || 'Other';
    record[category] = (record[category] || 0) + Number(item.amount);
    return record;
  }, {});

  const topCategory = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  return topCategory ? `${topCategory[0]} (${formatCurrency(topCategory[1])})` : 'N/A';
}

function renderReport() {
  if (!expenses.length) {
    reportTotalEl.textContent = '₹0';
    reportAverageEl.textContent = '₹0';
    reportTopCategoryEl.textContent = 'N/A';
    reportMonthEl.textContent = 'No data';
    dailyReportEl.innerHTML = '<div class="expense-item"><span>No expense data available.</span></div>';
    return;
  }

  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const uniqueDates = Array.from(new Set(expenses.map(item => item.date))).sort();
  const average = uniqueDates.length ? total / uniqueDates.length : 0;
  const topCategory = getTopCategory(expenses);

  reportTotalEl.textContent = formatCurrency(total);
  reportAverageEl.textContent = formatCurrency(average.toFixed(0));
  reportTopCategoryEl.textContent = topCategory;
  reportMonthEl.textContent = formatMonth(expenses[0].date);

  const grouped = groupByDate(expenses);
  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(a) - new Date(b));

  dailyReportEl.innerHTML = '';
  sortedDates.forEach((date) => {
    const row = document.createElement('div');
    row.className = 'expense-item';
    row.innerHTML = `
      <span>${date}</span>
      <span class="amount">${formatCurrency(grouped[date].total)}</span>
      <span>${grouped[date].count} entries</span>
    `;
    dailyReportEl.appendChild(row);
  });
}

renderReport();
