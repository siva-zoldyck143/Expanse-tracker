(() => {
  'use strict';

  // ==================== CONSTANTS & CONFIG ====================
  const STORAGE_KEYS = {
    EXPENSES: 'splitspend_expenses_v1',
    BUDGET: 'splitspend_budget_v1',
  };

  const DEFAULT_BUDGET = 5000;

  const CATEGORIES = {
    Food: {
      color: '#10b981',
      badgeBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      iconPath:
        'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z',
    },
    Travel: {
      color: '#38bdf8',
      badgeBg: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
      iconPath:
        'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
    },
    'Recharge/Bills': {
      color: '#818cf8',
      badgeBg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
      iconPath:
        'M13 10V3L4 14h7v7l9-11h-7z',
    },
    Entertainment: {
      color: '#f59e0b',
      badgeBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      iconPath:
        'M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    Other: {
      color: '#f472b6',
      badgeBg: 'bg-pink-500/15 text-pink-400 border-pink-500/30',
      iconPath:
        'M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z',
    },
  };

  const CATEGORY_NAMES = Object.keys(CATEGORIES);

  function createSampleExpenses() {
    const now = Date.now();
    return [
      {
        id: 'sample-1',
        title: 'Canteen Lunch & Chai',
        amount: 240,
        category: 'Food',
        createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'sample-2',
        title: 'Metro & Auto Ride',
        amount: 180,
        category: 'Travel',
        createdAt: new Date(now - 26 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'sample-3',
        title: 'Mobile Data Recharge',
        amount: 349,
        category: 'Recharge/Bills',
        createdAt: new Date(now - 52 * 60 * 60 * 1000).toISOString(),
      },
    ];
  }

  // ==================== STATE ====================
  const state = {
    expenses: [],
    budget: DEFAULT_BUDGET,
    activeTab: 'dashboard',
    historyFilter: 'All',
    split: {
      totalBill: 600,
      friends: 3,
      tipPercent: 0,
    },
  };

  let spendingChart = null;
  let toastTimeout = null;

  // ==================== DOM ELEMENTS ====================
  const els = {
    monthLabel: document.getElementById('current-month-label'),
    resetDemoBtn: document.getElementById('reset-demo-btn'),

    // Tabs
    navTabs: document.querySelectorAll('.nav-tab'),
    tabPanels: {
      dashboard: document.getElementById('tab-dashboard'),
      split: document.getElementById('tab-split'),
      history: document.getElementById('tab-history'),
    },

    // Dashboard
    totalSpentDisplay: document.getElementById('total-spent-display'),
    budgetLimitDisplay: document.getElementById('budget-limit-display'),
    budgetRemainingLabel: document.getElementById('budget-remaining-label'),
    budgetProgressBar: document.getElementById('budget-progress-bar'),
    budgetPercentLabel: document.getElementById('budget-percent-label'),
    editBudgetBtn: document.getElementById('edit-budget-btn'),
    budgetEditForm: document.getElementById('budget-edit-form'),
    budgetInput: document.getElementById('budget-input'),
    cancelBudgetBtn: document.getElementById('cancel-budget-btn'),
    clearExpensesBtn: document.getElementById('clear-expenses-btn'),

    expenseCountBadge: document.getElementById('expense-count-badge'),
    chartCanvas: document.getElementById('spending-chart'),
    chartCenterLabel: document.getElementById('chart-center-label'),
    chartCenterAmount: document.getElementById('chart-center-amount'),
    chartEmptyState: document.getElementById('chart-empty-state'),
    categoryLegend: document.getElementById('category-legend'),

    addExpenseForm: document.getElementById('add-expense-form'),
    expenseAmount: document.getElementById('expense-amount'),
    expenseCategory: document.getElementById('expense-category'),
    expenseTitle: document.getElementById('expense-title'),

    // Split Bill
    splitTotalBill: document.getElementById('split-total-bill'),
    friendsMinusBtn: document.getElementById('friends-minus-btn'),
    friendsPlusBtn: document.getElementById('friends-plus-btn'),
    friendsCountDisplay: document.getElementById('friends-count-display'),
    tipButtons: document.querySelectorAll('.tip-btn'),
    splitNoteInput: document.getElementById('split-note-input'),
    splitCategorySelect: document.getElementById('split-category-select'),
    perPersonDisplay: document.getElementById('per-person-display'),
    splitFinalTotal: document.getElementById('split-final-total'),
    splitTipBadge: document.getElementById('split-tip-badge'),
    logMyShareBtn: document.getElementById('log-my-share-btn'),
    copySplitBtn: document.getElementById('copy-split-btn'),

    // History
    historySummarySubtitle: document.getElementById('history-summary-subtitle'),
    historyFilteredTotal: document.getElementById('history-filtered-total'),
    filterPills: document.querySelectorAll('.filter-pill'),
    historyList: document.getElementById('history-list'),
    historyEmptyState: document.getElementById('history-empty-state'),

    // Toast
    toastBanner: document.getElementById('toast-banner'),
    toastMessage: document.getElementById('toast-message'),
  };

  // ==================== HELPERS ====================
  function formatINR(value) {
    const num = Number(value) || 0;
    const isWhole = Math.abs(num - Math.round(num)) < 0.005;
    return (
      '₹' +
      num.toLocaleString('en-IN', {
        minimumFractionDigits: isWhole ? 0 : 2,
        maximumFractionDigits: 2,
      })
    );
  }

  function roundCurrency(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function formatDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'Just now';
    return date.toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'exp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  function showToast(message) {
    els.toastMessage.textContent = message;
    els.toastBanner.classList.add('show');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      els.toastBanner.classList.remove('show');
    }, 2400);
  }

  // ==================== STORAGE ====================
  function loadState() {
    try {
      const rawExpenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      if (rawExpenses === null) {
        state.expenses = createSampleExpenses();
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(state.expenses));
      } else {
        const parsed = JSON.parse(rawExpenses);
        state.expenses = Array.isArray(parsed)
          ? parsed.filter(
              (item) =>
                item &&
                typeof item.title === 'string' &&
                Number.isFinite(Number(item.amount)) &&
                Number(item.amount) > 0
            )
          : [];
      }
    } catch {
      state.expenses = createSampleExpenses();
    }

    try {
      const rawBudget = localStorage.getItem(STORAGE_KEYS.BUDGET);
      const parsedBudget = Number(rawBudget);
      if (rawBudget !== null && Number.isFinite(parsedBudget) && parsedBudget >= 100) {
        state.budget = parsedBudget;
      } else {
        state.budget = DEFAULT_BUDGET;
        localStorage.setItem(STORAGE_KEYS.BUDGET, String(state.budget));
      }
    } catch {
      state.budget = DEFAULT_BUDGET;
    }
  }

  function saveExpenses() {
    try {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(state.expenses));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function saveBudget() {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGET, String(state.budget));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  // ==================== TAB NAVIGATION ====================
  function switchTab(tabName) {
    if (!els.tabPanels[tabName]) return;
    state.activeTab = tabName;

    els.navTabs.forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    Object.entries(els.tabPanels).forEach(([key, panel]) => {
      panel.classList.toggle('hidden', key !== tabName);
    });

    if (tabName === 'dashboard' && spendingChart) {
      spendingChart.resize();
    }
  }

  // ==================== DASHBOARD RENDERING ====================
  function getCategoryTotals() {
    const totals = {};
    CATEGORY_NAMES.forEach((cat) => {
      totals[cat] = 0;
    });
    state.expenses.forEach((exp) => {
      const cat = CATEGORIES[exp.category] ? exp.category : 'Other';
      totals[cat] += Number(exp.amount) || 0;
    });
    return totals;
  }

  function renderSummaryCard() {
    const totalSpent = state.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const budget = state.budget;
    const rawPercent = budget > 0 ? (totalSpent / budget) * 100 : 0;
    const clampedPercent = Math.min(100, Math.max(0, rawPercent));
    const remaining = budget - totalSpent;

    els.totalSpentDisplay.textContent = formatINR(totalSpent);
    els.budgetLimitDisplay.textContent = formatINR(budget);
    els.budgetPercentLabel.textContent = `${Math.round(rawPercent)}% used`;
    els.budgetProgressBar.style.width = `${clampedPercent}%`;

    // Dynamic progress bar color based on usage
    els.budgetProgressBar.className = 'h-full rounded-full transition-all duration-500 ease-out';
    if (rawPercent >= 100) {
      els.budgetProgressBar.classList.add('bg-gradient-to-r', 'from-rose-500', 'to-red-500');
      els.budgetRemainingLabel.textContent = `${formatINR(Math.abs(remaining))} over budget`;
      els.budgetRemainingLabel.className = 'font-semibold text-rose-400';
    } else if (rawPercent >= 80) {
      els.budgetProgressBar.classList.add('bg-gradient-to-r', 'from-amber-400', 'to-orange-500');
      els.budgetRemainingLabel.textContent = `${formatINR(remaining)} left`;
      els.budgetRemainingLabel.className = 'font-semibold text-amber-300';
    } else {
      els.budgetProgressBar.classList.add('bg-gradient-to-r', 'from-emerald-500', 'to-indigo-500');
      els.budgetRemainingLabel.textContent = `${formatINR(remaining)} left`;
      els.budgetRemainingLabel.className = 'font-semibold text-emerald-300';
    }
  }

  function renderChartAndLegend() {
    const totals = getCategoryTotals();
    const totalSpent = Object.values(totals).reduce((a, b) => a + b, 0);
    const count = state.expenses.length;

    els.expenseCountBadge.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
    els.chartCenterAmount.textContent = formatINR(totalSpent);

    const hasData = totalSpent > 0;
    els.chartCanvas.classList.toggle('hidden', !hasData);
    els.chartCenterLabel.classList.toggle('hidden', !hasData);
    els.chartEmptyState.classList.toggle('hidden', hasData);

    const dataValues = CATEGORY_NAMES.map((cat) => roundCurrency(totals[cat]));
    const colors = CATEGORY_NAMES.map((cat) => CATEGORIES[cat].color);

    if (typeof Chart !== 'undefined') {
      if (!spendingChart) {
        const ctx = els.chartCanvas.getContext('2d');
        spendingChart = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: CATEGORY_NAMES,
            datasets: [
              {
                data: dataValues,
                backgroundColor: colors,
                borderColor: '#1e293b',
                borderWidth: 3,
                hoverOffset: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '68%',
            animation: {
              duration: 450,
            },
            plugins: {
              legend: {
                display: false,
              },
              tooltip: {
                backgroundColor: '#0f172a',
                titleColor: '#f8fafc',
                bodyColor: '#34d399',
                borderColor: '#334155',
                borderWidth: 1,
                padding: 10,
                callbacks: {
                  label(context) {
                    const val = Number(context.raw) || 0;
                    const pct = totalSpent > 0 ? Math.round((val / totalSpent) * 100) : 0;
                    return ` ${formatINR(val)} (${pct}%)`;
                  },
                },
              },
            },
          },
        });
      } else {
        spendingChart.data.datasets[0].data = dataValues;
        spendingChart.update();
      }
    }

    // Render compact category legend
    els.categoryLegend.innerHTML = '';
    CATEGORY_NAMES.forEach((cat) => {
      const val = totals[cat];
      const pill = document.createElement('div');
      pill.className =
        'flex items-center justify-between bg-slate-900/60 border border-slate-700/50 rounded-xl px-2.5 py-1.5';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-2 min-w-0';

      const dot = document.createElement('span');
      dot.className = 'w-2.5 h-2.5 rounded-full shrink-0';
      dot.style.backgroundColor = CATEGORIES[cat].color;

      const name = document.createElement('span');
      name.className = 'text-slate-300 font-medium truncate';
      name.textContent = cat;

      left.appendChild(dot);
      left.appendChild(name);

      const amountSpan = document.createElement('span');
      amountSpan.className = 'font-bold text-white ml-2 shrink-0';
      amountSpan.textContent = formatINR(val);

      pill.appendChild(left);
      pill.appendChild(amountSpan);
      els.categoryLegend.appendChild(pill);
    });
  }

  // ==================== HISTORY RENDERING ====================
  function renderHistory() {
    const filter = state.historyFilter;
    const filtered =
      filter === 'All'
        ? state.expenses
        : state.expenses.filter((exp) => exp.category === filter);

    const filteredTotal = filtered.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    els.historyFilteredTotal.textContent = formatINR(filteredTotal);

    const itemWord = filtered.length === 1 ? 'expense' : 'expenses';
    els.historySummarySubtitle.textContent =
      filter === 'All'
        ? `Showing ${filtered.length} ${itemWord}`
        : `Showing ${filtered.length} ${filter} ${itemWord}`;

    els.filterPills.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });

    els.historyList.innerHTML = '';
    els.historyEmptyState.classList.toggle('hidden', filtered.length > 0);

    filtered.forEach((exp) => {
      const catInfo = CATEGORIES[exp.category] || CATEGORIES.Other;

      const li = document.createElement('li');
      li.className =
        'expense-item bg-[#1e293b] glass-card rounded-2xl p-3.5 border border-slate-700/60 flex items-center justify-between gap-3 shadow-sm';

      const leftWrap = document.createElement('div');
      leftWrap.className = 'flex items-center gap-3 min-w-0';

      // Category icon badge
      const iconBox = document.createElement('div');
      iconBox.className = `w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${catInfo.badgeBg}`;
      iconBox.innerHTML = `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="${catInfo.iconPath}" /></svg>`;

      const textWrap = document.createElement('div');
      textWrap.className = 'min-w-0';

      const titleEl = document.createElement('p');
      titleEl.className = 'text-sm font-semibold text-white truncate';
      titleEl.textContent = exp.title;

      const metaEl = document.createElement('p');
      metaEl.className = 'text-[11px] text-slate-400 mt-0.5 truncate';
      metaEl.textContent = `${exp.category} • ${formatDateTime(exp.createdAt)}`;

      textWrap.appendChild(titleEl);
      textWrap.appendChild(metaEl);
      leftWrap.appendChild(iconBox);
      leftWrap.appendChild(textWrap);

      const rightWrap = document.createElement('div');
      rightWrap.className = 'flex items-center gap-2 shrink-0';

      const amountEl = document.createElement('span');
      amountEl.className = 'text-sm font-extrabold text-white';
      amountEl.textContent = formatINR(exp.amount);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className =
        'p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors';
      delBtn.setAttribute('aria-label', `Delete ${exp.title}`);
      delBtn.innerHTML =
        '<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>';
      delBtn.addEventListener('click', () => deleteExpense(exp.id));

      rightWrap.appendChild(amountEl);
      rightWrap.appendChild(delBtn);

      li.appendChild(leftWrap);
      li.appendChild(rightWrap);
      els.historyList.appendChild(li);
    });
  }

  // ==================== SPLIT BILL LOGIC ====================
  function getSplitCalculation() {
    const baseBill = Math.max(0, Number(state.split.totalBill) || 0);
    const friends = Math.max(2, Number(state.split.friends) || 2);
    const tipPercent = Number(state.split.tipPercent) || 0;
    const tipAmount = baseBill * (tipPercent / 100);
    const finalTotal = roundCurrency(baseBill + tipAmount);
    const perPerson = roundCurrency(finalTotal / friends);

    return { baseBill, friends, tipPercent, tipAmount, finalTotal, perPerson };
  }

  function renderSplitBill() {
    const { friends, tipPercent, finalTotal, perPerson } = getSplitCalculation();

    els.friendsCountDisplay.textContent = String(friends);
    els.friendsMinusBtn.disabled = friends <= 2;

    els.tipButtons.forEach((btn) => {
      const btnTip = Number(btn.dataset.tip);
      btn.classList.toggle('active', btnTip === tipPercent);
    });

    els.perPersonDisplay.textContent = formatINR(perPerson);
    els.splitFinalTotal.textContent = formatINR(finalTotal);
    els.splitTipBadge.textContent =
      tipPercent > 0 ? `Includes ${tipPercent}% tip/tax` : 'No tip added';
  }

  // ==================== MUTATIONS ====================
  function addExpense(title, amount, category) {
    const cleanTitle = title.trim();
    const numericAmount = roundCurrency(amount);
    if (!cleanTitle || !Number.isFinite(numericAmount) || numericAmount <= 0) return false;

    const newExpense = {
      id: generateId(),
      title: cleanTitle,
      amount: numericAmount,
      category: CATEGORIES[category] ? category : 'Other',
      createdAt: new Date().toISOString(),
    };

    state.expenses.unshift(newExpense);
    saveExpenses();
    renderAll();
    return true;
  }

  function deleteExpense(id) {
    const target = state.expenses.find((e) => e.id === id);
    state.expenses = state.expenses.filter((e) => e.id !== id);
    saveExpenses();
    renderAll();
    if (target) {
      showToast(`Removed "${target.title}"`);
    }
  }

  function renderAll() {
    renderSummaryCard();
    renderChartAndLegend();
    renderHistory();
    renderSplitBill();
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    // Bottom Navigation
    els.navTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
      });
    });

    // Reset Demo Data
    els.resetDemoBtn.addEventListener('click', () => {
      state.expenses = createSampleExpenses();
      state.budget = DEFAULT_BUDGET;
      state.historyFilter = 'All';
      saveExpenses();
      saveBudget();
      renderAll();
      showToast('Demo data & ₹5,000 budget restored');
    });

    // Clear All Expenses
    els.clearExpensesBtn.addEventListener('click', () => {
      if (state.expenses.length === 0) {
        showToast('No expenses to clear');
        return;
      }
      state.expenses = [];
      saveExpenses();
      renderAll();
      showToast('All expenses cleared');
    });

    // Budget Editor
    els.editBudgetBtn.addEventListener('click', () => {
      els.budgetInput.value = String(state.budget);
      els.budgetEditForm.classList.remove('hidden');
      els.budgetInput.focus();
      els.budgetInput.select();
    });

    els.cancelBudgetBtn.addEventListener('click', () => {
      els.budgetEditForm.classList.add('hidden');
    });

    els.budgetEditForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = roundCurrency(els.budgetInput.value);
      if (!Number.isFinite(val) || val < 100) {
        showToast('Budget must be at least ₹100');
        return;
      }
      state.budget = val;
      saveBudget();
      els.budgetEditForm.classList.add('hidden');
      renderSummaryCard();
      showToast(`Monthly budget updated to ${formatINR(val)}`);
    });

    // Quick Add Expense
    els.addExpenseForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseFloat(els.expenseAmount.value);
      const title = els.expenseTitle.value;
      const category = els.expenseCategory.value;

      if (!Number.isFinite(amount) || amount <= 0) {
        showToast('Enter a valid amount greater than ₹0');
        els.expenseAmount.focus();
        return;
      }
      if (!title.trim()) {
        showToast('Please enter a title or note');
        els.expenseTitle.focus();
        return;
      }

      if (addExpense(title, amount, category)) {
        els.addExpenseForm.reset();
        els.expenseCategory.value = category;
        showToast(`Added ${formatINR(amount)} to ${category}`);
      }
    });

    // Split Bill Controls
    els.splitTotalBill.addEventListener('input', () => {
      const val = parseFloat(els.splitTotalBill.value);
      state.split.totalBill = Number.isFinite(val) && val >= 0 ? val : 0;
      renderSplitBill();
    });

    els.friendsMinusBtn.addEventListener('click', () => {
      if (state.split.friends > 2) {
        state.split.friends -= 1;
        renderSplitBill();
      }
    });

    els.friendsPlusBtn.addEventListener('click', () => {
      if (state.split.friends < 99) {
        state.split.friends += 1;
        renderSplitBill();
      }
    });

    els.tipButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.split.tipPercent = Number(btn.dataset.tip) || 0;
        renderSplitBill();
      });
    });

    els.logMyShareBtn.addEventListener('click', () => {
      const { friends, perPerson } = getSplitCalculation();
      if (perPerson <= 0) {
        showToast('Enter a valid bill amount first');
        els.splitTotalBill.focus();
        return;
      }
      const note = els.splitNoteInput.value.trim();
      const category = els.splitCategorySelect.value;
      const title = note
        ? `Split: ${note} (1/${friends})`
        : `Split Bill Share (1/${friends})`;

      if (addExpense(title, perPerson, category)) {
        els.splitNoteInput.value = '';
        showToast(`Logged your ${formatINR(perPerson)} share to ${category}`);
      }
    });

    els.copySplitBtn.addEventListener('click', async () => {
      const { baseBill, friends, tipPercent, finalTotal, perPerson } = getSplitCalculation();
      if (baseBill <= 0) {
        showToast('Enter a bill amount to copy');
        els.splitTotalBill.focus();
        return;
      }

      const note = els.splitNoteInput.value.trim();
      const prefix = note ? `${note} — ` : '';
      const totalPart =
        tipPercent > 0
          ? `Total: ${formatINR(baseBill)} + ${tipPercent}% tip (${formatINR(finalTotal)})`
          : `Total: ${formatINR(finalTotal)}`;
      const summaryText = `${prefix}${totalPart} | Split among ${friends} friends = ${formatINR(perPerson)} each`;

      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(summaryText);
        } else {
          const helper = document.createElement('textarea');
          helper.value = summaryText;
          helper.setAttribute('readonly', '');
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.appendChild(helper);
          helper.select();
          document.execCommand('copy');
          document.body.removeChild(helper);
        }
        showToast('Split summary copied for WhatsApp!');
      } catch {
        showToast('Could not access clipboard');
      }
    });

    // History Filter Pills
    els.filterPills.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyFilter = btn.dataset.filter || 'All';
        renderHistory();
      });
    });
  }

  // ==================== INITIALIZATION ====================
  function init() {
    els.monthLabel.textContent = new Date().toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });

    loadState();
    bindEvents();
    renderAll();
    switchTab('dashboard');
  }

  init();
})();
