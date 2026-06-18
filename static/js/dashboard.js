const getCanvasContext = (id) => {
  const element = document.getElementById(id);
  return element && element.getContext ? element.getContext('2d') : null;
};

const monthCtx = getCanvasContext('monthChart');
const categoryCtx = getCanvasContext('categoryChart');
const dailyCtx = getCanvasContext('dailyChart');

const dashboardDataElement = document.getElementById('dashboard-data');
const dashboardData = dashboardDataElement ? dashboardDataElement.dataset : {};
const parseDataset = (value) => {
  try {
    return JSON.parse(value || '[]');
  } catch (error) {
    return [];
  }
};

const monthLabels = parseDataset(dashboardData.monthLabels);
const monthValues = parseDataset(dashboardData.monthValues);
const categoryLabels = parseDataset(dashboardData.categoryLabels);
const categoryValues = parseDataset(dashboardData.categoryValues);
const dailyLabels = parseDataset(dashboardData.dailyLabels);
const dailyValues = parseDataset(dashboardData.dailyValues);

const hasMonthData = monthLabels.length && monthValues.length;
const hasCategoryData = categoryLabels.length && categoryValues.length;
const hasDailyData = dailyLabels.length && dailyValues.length;
const hasChartData = hasMonthData || hasCategoryData || hasDailyData;

const createGradient = (ctx, startColor, endColor) => {
  const gradient = ctx.createLinearGradient(0, 0, 0, 320);
  gradient.addColorStop(0, startColor);
  gradient.addColorStop(1, endColor);
  return gradient;
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 1200, easing: 'easeOutQuart' },
  interaction: { mode: 'nearest', intersect: false },
  plugins: {
    legend: { display: false }
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
    y: { grid: { color: 'rgba(148, 163, 184, 0.08)' }, ticks: { color: '#94a3b8' } }
  }
};

const showEmptyMessage = (ctx, message) => {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  ctx.font = '14px Inter, sans-serif';
  ctx.fillText(message, width / 2, height / 2);
  ctx.restore();
};

const monthGradient = monthCtx ? createGradient(monthCtx, 'rgba(108, 99, 255, 0.24)', 'rgba(108, 99, 255, 0.01)') : null;
const dailyGradient = dailyCtx ? createGradient(dailyCtx, 'rgba(34, 197, 94, 0.35)', 'rgba(34, 197, 94, 0.04)') : null;

if (monthCtx && hasMonthData) {
  new Chart(monthCtx, {
    type: 'line',
    data: {
      labels: monthLabels,
      datasets: [{
        label: 'Monthly Spending',
        data: monthValues,
        borderColor: '#6c63ff',
        backgroundFill: monthGradient,
        fill: true,
        tension: 0.36,
        pointBackgroundColor: '#6c63ff',
        pointBorderColor: '#060812',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
        borderWidth: 3,
      }]
    },
    options: {
      ...chartOptions,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (context) => `₹${context.parsed.y.toLocaleString('en-IN')}` } }
      }
    }
  });
} else if (monthCtx) {
  showEmptyMessage(monthCtx, 'No monthly history data available.');
}

if (categoryCtx && hasCategoryData) {
  new Chart(categoryCtx, {
    type: 'doughnut',
    data: {
      labels: categoryLabels,
      datasets: [{
        data: categoryValues,
        backgroundColor: ['#7c5cff', '#22c55e', '#38bdf8', '#f43f5e', '#c084fc', '#fbbf24'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#cbd5e1' } },
        tooltip: { callbacks: { label: (context) => `${context.label}: ₹${context.parsed.toLocaleString('en-IN')}` } }
      }
    }
  });
} else if (categoryCtx) {
  showEmptyMessage(categoryCtx, 'No category data available.');
}

if (dailyCtx && hasDailyData) {
  new Chart(dailyCtx, {
    type: 'bar',
    data: {
      labels: dailyLabels,
      datasets: [{
        label: 'Avg Daily Spend',
        data: dailyValues,
        backgroundColor: dailyGradient,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#22c55e'
      }]
    },
    options: {
      ...chartOptions,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (context) => `₹${context.parsed.y.toLocaleString('en-IN')}` } }
      }
    }
  });
} else if (dailyCtx) {
  showEmptyMessage(dailyCtx, 'No daily trend data available.');
}
