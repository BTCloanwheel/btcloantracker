// btcloantracker - Main Application JavaScript
// ==========================================

// User & Subscription State
let currentUser = null;
let userTier = 'free'; // 'free', 'standard', 'pro'

// Data Store
let data = {
    btcLoan: {
        currentPrice: 97500,
        startDate: '2024-12-01',
        startPrice: 95000,
        initialLoan: 50000,
        loanOwed: 50250,
        collateral: 1.5,
        interestRate: 12.5,
        unappliedUsdc: 0
    },
    highYield: [
        { ticker: 'HOOY', shares: 100, price: 18.50, costBasis: 1750, divPerShare: 0.35, frequency: 'Weekly' },
        { ticker: 'PLTY', shares: 150, price: 22.30, costBasis: 3200, divPerShare: 0.42, frequency: 'Weekly' },
        { ticker: 'NVDY', shares: 80, price: 25.10, costBasis: 1900, divPerShare: 0.38, frequency: 'Weekly' },
        { ticker: 'HOOW', shares: 120, price: 19.75, costBasis: 2250, divPerShare: 0.32, frequency: 'Weekly' },
        { ticker: 'PLTW', shares: 90, price: 21.40, costBasis: 1850, divPerShare: 0.40, frequency: 'Weekly' },
        { ticker: 'GLDW', shares: 75, price: 24.80, costBasis: 1800, divPerShare: 0.28, frequency: 'Weekly' },
        { ticker: 'MSTY', shares: 200, price: 28.90, costBasis: 5500, divPerShare: 0.55, frequency: 'Weekly' },
        { ticker: 'BLOX', shares: 60, price: 15.20, costBasis: 880, divPerShare: 0.25, frequency: 'Weekly' },
        { ticker: 'MAGY', shares: 110, price: 17.60, costBasis: 1850, divPerShare: 0.30, frequency: 'Weekly' }
    ],
    stabilizers: [
        { ticker: 'QQQI', shares: 50, price: 52.40, costBasis: 2500, divPerShare: 1.20, frequency: 'Monthly' },
        { ticker: 'GLDI', shares: 80, price: 18.90, costBasis: 1450, divPerShare: 0.45, frequency: 'Monthly' },
        { ticker: 'XLVI', shares: 40, price: 48.30, costBasis: 1850, divPerShare: 0.95, frequency: 'Monthly' },
        { ticker: 'BTCI', shares: 30, price: 35.70, costBasis: 1000, divPerShare: 0.75, frequency: 'Monthly' }
    ],
    growth: [
        { ticker: 'VOO', shares: 10, price: 545.20, costBasis: 5200, divPerShare: 1.75, frequency: 'Quarterly' },
        { ticker: 'VGT', shares: 8, price: 612.80, costBasis: 4700, divPerShare: 0.95, frequency: 'Quarterly' }
    ],
    dividendsLog: [
        { timestamp: '2025-01-15 09:30:00', date: '2025-01-15', ticker: 'MSTY', amount: 110.00, notes: 'Weekly payout' },
        { timestamp: '2025-01-15 09:31:00', date: '2025-01-15', ticker: 'HOOY', amount: 35.00, notes: 'Weekly payout' },
        { timestamp: '2025-01-08 10:15:00', date: '2025-01-08', ticker: 'PLTY', amount: 63.00, notes: 'Weekly payout' },
        { timestamp: '2025-01-08 10:16:00', date: '2025-01-08', ticker: 'NVDY', amount: 30.40, notes: 'Weekly payout' },
        { timestamp: '2025-01-01 11:00:00', date: '2025-01-01', ticker: 'QQQI', amount: 60.00, notes: 'Monthly payout' },
        { timestamp: '2024-12-25 09:00:00', date: '2024-12-25', ticker: 'MSTY', amount: 108.00, notes: 'Weekly payout' },
        { timestamp: '2024-12-18 09:30:00', date: '2024-12-18', ticker: 'HOOY', amount: 34.50, notes: 'Weekly payout' },
        { timestamp: '2024-12-15 10:00:00', date: '2024-12-15', ticker: 'VOO', amount: 17.50, notes: 'Quarterly payout' },
        { timestamp: '2024-12-10 09:00:00', date: '2024-12-10', ticker: 'PLTY', amount: 61.00, notes: 'Weekly payout' },
        { timestamp: '2024-12-05 09:00:00', date: '2024-12-05', ticker: 'MSTY', amount: 105.00, notes: 'Weekly payout' },
        { timestamp: '2024-11-28 09:00:00', date: '2024-11-28', ticker: 'MSTY', amount: 98.00, notes: 'Weekly payout' },
        { timestamp: '2024-11-20 09:00:00', date: '2024-11-20', ticker: 'HOOY', amount: 32.00, notes: 'Weekly payout' },
        { timestamp: '2024-11-15 09:00:00', date: '2024-11-15', ticker: 'QQQI', amount: 55.00, notes: 'Monthly payout' }
    ],
    interestTracking: [
        { date: '2024-12-01', apr: 12.0, btcPrice: 95000, owed: 50000, unapplied: 0, projected: 50000, ltv: 35.09 },
        { date: '2024-12-15', apr: 12.5, btcPrice: 98000, owed: 50125, unapplied: 100, projected: 50025, ltv: 34.10 },
        { date: '2025-01-01', apr: 12.5, btcPrice: 96500, owed: 50250, unapplied: 200, projected: 50050, ltv: 34.72 },
        { date: '2025-01-15', apr: 12.5, btcPrice: 97500, owed: 50375, unapplied: 0, projected: 50375, ltv: 34.43 }
    ]
};

// Settings
let settings = {
    finnhubApiKey: '',
    refreshInterval: 0,
    autoRefreshBtc: true,
    autoRefreshStocks: false
};

// Charts
let dividendChart = null;
let interestChart = null;
let weeklySparkline = null;
let monthlySparkline = null;

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    loadSettings();
    loadUser();
    renderAll();
    initCharts();
    updateDividendTickerOptions();
    setupDragDrop();
    checkTierGates();
    refreshPrices();

    // Set up auto-refresh
    if (settings.refreshInterval > 0) {
        setInterval(refreshPrices, settings.refreshInterval * 1000);
    }
});

// ==========================================
// TAB SWITCHING
// ==========================================

function switchTab(tabId) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelector(`[onclick="switchTab('${tabId}')"]`).classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.auth-tab[onclick="switchAuthTab('${tab}')"]`).classList.add('active');
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
}

// ==========================================
// FORMATTING HELPERS
// ==========================================

function fmt(num, decimals = 0) {
    return '$' + num.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
}

function fmtPct(num, decimals = 1) {
    const sign = num > 0 ? '+' : '';
    return sign + num.toFixed(decimals) + '%';
}

function fmtCompact(num) {
    if (Math.abs(num) >= 1000000) return '$' + (num / 1000000).toFixed(1) + 'M';
    if (Math.abs(num) >= 1000) return '$' + (num / 1000).toFixed(1) + 'K';
    return '$' + num.toFixed(0);
}

// ==========================================
// PRICE REFRESH (BTC + STOCKS)
// ==========================================

async function refreshPrices() {
    const btn = document.getElementById('refresh-btn');
    const status = document.getElementById('refresh-status');

    btn.innerHTML = '<span class="spinner"></span> Refreshing...';
    status.textContent = 'Updating...';
    status.classList.add('loading');

    try {
        // Fetch BTC price from CoinGecko
        const btcResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true');
        const btcData = await btcResponse.json();

        if (btcData.bitcoin) {
            data.btcLoan.currentPrice = btcData.bitcoin.usd;
            document.getElementById('btc-current-price').value = btcData.bitcoin.usd;
            document.getElementById('header-btc-price').textContent = fmtCompact(btcData.bitcoin.usd);

            const change24h = btcData.bitcoin.usd_24h_change;
            const changeEl = document.getElementById('btc-change');
            changeEl.textContent = fmtPct(change24h);
            changeEl.className = change24h >= 0 ? 'positive' : 'negative';
        }

        // Fetch stock prices if API key is set and tier allows
        if (settings.finnhubApiKey && canAccessFeature('standard')) {
            await refreshStockPrices();
        }

        status.textContent = 'Updated: ' + new Date().toLocaleTimeString();
        status.classList.remove('loading');

        updateLoanCalculations();
        renderAll();
        saveData();

    } catch (error) {
        console.error('Price fetch error:', error);
        status.textContent = 'Update failed';
        status.classList.remove('loading');
    }

    btn.innerHTML = '<span>↻</span> Refresh Prices';
}

async function refreshStockPrices() {
    const allStocks = [...data.highYield, ...data.stabilizers, ...data.growth];
    const tickersToFetch = userTier === 'free' ? allStocks.slice(0, 5) : allStocks;

    for (const stock of tickersToFetch) {
        try {
            const response = await fetch(
                `https://finnhub.io/api/v1/quote?symbol=${stock.ticker}&token=${settings.finnhubApiKey}`
            );
            const quote = await response.json();

            if (quote.c && quote.c > 0) {
                stock.price = quote.c;
            }

            // Rate limit: Finnhub free tier is 60 calls/minute
            await new Promise(resolve => setTimeout(resolve, 100));
        } catch (e) {
            console.warn(`Failed to fetch ${stock.ticker}:`, e);
        }
    }
}

// ==========================================
// STOCK TABLE RENDERING
// ==========================================

function calcStockMetrics(stock) {
    const marketValue = stock.shares * stock.price;
    const unrealized = marketValue - stock.costBasis;
    const periodDividends = stock.shares * stock.divPerShare;
    const totalReturn = unrealized + periodDividends;
    return { marketValue, unrealized, periodDividends, totalReturn };
}

function renderStockTable(category, tbodyId, summaryIds) {
    const tbody = document.getElementById(tbodyId);
    let totalValue = 0, totalDividends = 0, totalGL = 0;

    tbody.innerHTML = data[category].map((stock, idx) => {
        const m = calcStockMetrics(stock);
        totalValue += m.marketValue;
        totalDividends += m.periodDividends;
        totalGL += m.unrealized;

        const freqLabel = category === 'highYield' ? 'Weekly' : category === 'stabilizers' ? 'Monthly' : 'Quarterly';

        return `<tr>
            <td class="ticker-cell">${stock.ticker}</td>
            <td><input type="number" class="editable" value="${stock.shares}" onchange="updateStock('${category}', ${idx}, 'shares', this.value)"></td>
            <td><input type="number" class="editable" value="${stock.price}" step="0.01" onchange="updateStock('${category}', ${idx}, 'price', this.value)"></td>
            <td>${fmt(m.marketValue)}</td>
            <td><input type="number" class="editable" value="${stock.costBasis}" onchange="updateStock('${category}', ${idx}, 'costBasis', this.value)"></td>
            <td class="${m.unrealized >= 0 ? 'positive' : 'negative'}">${fmt(m.unrealized)}</td>
            <td><input type="number" class="editable" value="${stock.divPerShare}" step="0.01" onchange="updateStock('${category}', ${idx}, 'divPerShare', this.value)"></td>
            <td>${freqLabel}</td>
            <td class="positive">${fmt(m.periodDividends, 2)}</td>
            <td class="${m.totalReturn >= 0 ? 'positive' : 'negative'}">${fmt(m.totalReturn)}</td>
            <td><button class="danger small" onclick="deleteStock('${category}', ${idx})">×</button></td>
        </tr>`;
    }).join('');

    document.getElementById(summaryIds.value).textContent = fmt(totalValue);
    document.getElementById(summaryIds.dividends).textContent = fmt(totalDividends, 2);
    document.getElementById(summaryIds.gl).textContent = fmt(totalGL);
    document.getElementById(summaryIds.gl).className = `summary-value ${totalGL >= 0 ? 'positive' : 'negative'}`;

    return { totalValue, totalDividends, totalGL };
}

function renderHighYield() {
    return renderStockTable('highYield', 'highYieldBody', {
        value: 'hy-total-value',
        dividends: 'hy-total-dividends',
        gl: 'hy-total-gl'
    });
}

function renderStabilizers() {
    return renderStockTable('stabilizers', 'stabilizersBody', {
        value: 'stab-total-value',
        dividends: 'stab-total-dividends',
        gl: 'stab-total-gl'
    });
}

function renderGrowth() {
    return renderStockTable('growth', 'growthBody', {
        value: 'growth-total-value',
        dividends: 'growth-total-dividends',
        gl: 'growth-total-gl'
    });
}

function updateStock(category, idx, field, value) {
    data[category][idx][field] = parseFloat(value) || 0;
    renderAll();
    saveData();
}

function addStock(category) {
    const ticker = prompt('Enter ticker symbol:');
    if (ticker) {
        const freq = category === 'highYield' ? 'Weekly' : category === 'stabilizers' ? 'Monthly' : 'Quarterly';
        data[category].push({
            ticker: ticker.toUpperCase(),
            shares: 0, price: 0, costBasis: 0, divPerShare: 0, frequency: freq
        });
        renderAll();
        saveData();
    }
}

function deleteStock(category, idx) {
    if (confirm('Delete ' + data[category][idx].ticker + '?')) {
        data[category].splice(idx, 1);
        renderAll();
        saveData();
    }
}

// ==========================================
// DIVIDENDS LOG
// ==========================================

function renderDividendsLog() {
    const tbody = document.getElementById('dividendsLogBody');
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let total = 0, thisMonthTotal = 0;
    const sorted = [...data.dividendsLog].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    tbody.innerHTML = sorted.map((entry) => {
        total += entry.amount;
        if (entry.date.substring(0, 7) === thisMonth) thisMonthTotal += entry.amount;

        return `<tr>
            <td>${entry.timestamp}</td>
            <td>${entry.date}</td>
            <td class="ticker-cell">${entry.ticker}</td>
            <td class="positive">${fmt(entry.amount, 2)}</td>
            <td>${new Date(entry.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</td>
            <td>${entry.notes || ''}</td>
            <td><button class="danger small" onclick="deleteDividend('${entry.timestamp}')">×</button></td>
        </tr>`;
    }).join('');

    document.getElementById('log-total-dividends').textContent = fmt(total, 2);
    document.getElementById('log-this-month').textContent = fmt(thisMonthTotal, 2);
    document.getElementById('log-entry-count').textContent = data.dividendsLog.length;

    return total;
}

function logDividend() {
    const date = document.getElementById('div-date').value;
    const ticker = document.getElementById('div-ticker').value;
    const amount = parseFloat(document.getElementById('div-amount').value);
    const notes = document.getElementById('div-notes').value;

    if (!date || !ticker || isNaN(amount)) {
        alert('Please fill in date, ticker, and amount');
        return;
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    data.dividendsLog.push({ timestamp, date, ticker, amount, notes });

    document.getElementById('div-date').value = '';
    document.getElementById('div-ticker').value = '';
    document.getElementById('div-amount').value = '';
    document.getElementById('div-notes').value = '';

    renderAll();
    saveData();
}

function deleteDividend(timestamp) {
    if (confirm('Delete this dividend entry?')) {
        const idx = data.dividendsLog.findIndex(e => e.timestamp === timestamp);
        if (idx > -1) {
            data.dividendsLog.splice(idx, 1);
            renderAll();
            saveData();
        }
    }
}

function updateDividendTickerOptions() {
    const select = document.getElementById('div-ticker');
    const allTickers = [
        ...data.highYield.map(s => s.ticker),
        ...data.stabilizers.map(s => s.ticker),
        ...data.growth.map(s => s.ticker)
    ];
    select.innerHTML = '<option value="">Select...</option>' +
        allTickers.map(t => `<option value="${t}">${t}</option>`).join('');
}

// ==========================================
// BTC LOAN CALCULATIONS
// ==========================================

function updateLoanCalculations() {
    data.btcLoan.currentPrice = parseFloat(document.getElementById('btc-current-price').value) || 0;
    data.btcLoan.startDate = document.getElementById('btc-start-date').value;
    data.btcLoan.startPrice = parseFloat(document.getElementById('btc-start-price').value) || 0;
    data.btcLoan.initialLoan = parseFloat(document.getElementById('btc-initial-loan').value) || 0;
    data.btcLoan.loanOwed = parseFloat(document.getElementById('btc-loan-owed').value) || 0;
    data.btcLoan.collateral = parseFloat(document.getElementById('btc-collateral').value) || 0;
    data.btcLoan.interestRate = parseFloat(document.getElementById('btc-interest-rate').value) || 0;
    data.btcLoan.unappliedUsdc = parseFloat(document.getElementById('btc-unapplied-usdc').value) || 0;

    renderLoanMetrics();
    renderDashboard();
    saveData();
}

function renderLoanMetrics() {
    const loan = data.btcLoan;
    const collateralValue = loan.collateral * loan.currentPrice;
    const ltv = collateralValue > 0 ? (loan.loanOwed / collateralValue) * 100 : 0;
    const liquidationPrice = loan.collateral > 0 ? loan.loanOwed / (loan.collateral * 0.83) : 0;
    const monthlyInterest = (loan.loanOwed * (loan.interestRate / 100)) / 12;

    document.getElementById('btc-collateral-value').textContent = fmt(collateralValue);
    document.getElementById('btc-ltv').textContent = ltv.toFixed(1) + '%';
    document.getElementById('btc-liquidation').textContent = fmt(liquidationPrice);
    document.getElementById('btc-monthly-interest').textContent = fmt(monthlyInterest);

    return { collateralValue, ltv, liquidationPrice, monthlyInterest };
}

function renderInterestTable() {
    const tbody = document.getElementById('interestTableBody');
    tbody.innerHTML = data.interestTracking.map((entry, idx) => `<tr>
        <td>${entry.date}</td>
        <td>${entry.apr}%</td>
        <td>${fmt(entry.btcPrice)}</td>
        <td>${fmt(entry.owed)}</td>
        <td>${fmt(entry.unapplied)}</td>
        <td>${fmt(entry.projected)}</td>
        <td>${entry.ltv.toFixed(1)}%</td>
        <td><button class="danger small" onclick="deleteInterestEntry(${idx})">×</button></td>
    </tr>`).join('');
}

function addInterestEntry() {
    const loan = data.btcLoan;
    const collateralValue = loan.collateral * loan.currentPrice;
    const ltv = collateralValue > 0 ? (loan.loanOwed / collateralValue) * 100 : 0;

    data.interestTracking.push({
        date: new Date().toISOString().split('T')[0],
        apr: loan.interestRate,
        btcPrice: loan.currentPrice,
        owed: loan.loanOwed,
        unapplied: loan.unappliedUsdc,
        projected: loan.loanOwed - loan.unappliedUsdc,
        ltv: ltv
    });

    renderInterestTable();
    updateInterestChart();
    saveData();
}

function deleteInterestEntry(idx) {
    if (confirm('Delete this entry?')) {
        data.interestTracking.splice(idx, 1);
        renderInterestTable();
        updateInterestChart();
        saveData();
    }
}

// ==========================================
// DASHBOARD RENDERING
// ==========================================

function getMonthlyDividends() {
    const byMonth = {};
    data.dividendsLog.forEach(entry => {
        const month = entry.date.substring(0, 7);
        byMonth[month] = (byMonth[month] || 0) + entry.amount;
    });
    return byMonth;
}

function getWeeklyDividends() {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return data.dividendsLog
        .filter(entry => new Date(entry.date) >= oneWeekAgo)
        .reduce((sum, entry) => sum + entry.amount, 0);
}

function getDailyDividends(days = 30) {
    const result = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const dayTotal = data.dividendsLog
            .filter(e => e.date === dateStr)
            .reduce((sum, e) => sum + e.amount, 0);
        result.push(dayTotal);
    }
    return result;
}

function linearRegression(values) {
    const n = values.length;
    if (n < 2) return { slope: 0, intercept: values[0] || 0 };
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
        sumX += i; sumY += values[i]; sumXY += i * values[i]; sumX2 += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return { slope, intercept };
}

function renderDashboard() {
    const hy = renderHighYield();
    const stab = renderStabilizers();
    const gr = renderGrowth();
    const totalDividends = renderDividendsLog();
    renderLoanMetrics();
    renderInterestTable();

    // Totals
    const totalMarketValue = hy.totalValue + stab.totalValue + gr.totalValue;
    const totalCostBasis = [...data.highYield, ...data.stabilizers, ...data.growth]
        .reduce((s, st) => s + st.costBasis, 0);
    const totalUnrealized = hy.totalGL + stab.totalGL + gr.totalGL;

    // Portfolio Snapshot
    document.getElementById('snap-market-value').textContent = fmtCompact(totalMarketValue);
    document.getElementById('snap-cost-basis').textContent = fmtCompact(totalCostBasis);
    document.getElementById('snap-unrealized').textContent = fmtCompact(Math.abs(totalUnrealized));
    document.getElementById('snap-unrealized').className = `metric-big ${totalUnrealized >= 0 ? 'positive' : 'negative'}`;
    const unrealizedPct = totalCostBasis > 0 ? (totalUnrealized / totalCostBasis) * 100 : 0;
    document.getElementById('snap-unrealized-pct').textContent = fmtPct(unrealizedPct);
    document.getElementById('snap-dividends').textContent = fmtCompact(totalDividends);

    // Monthly calculations
    const monthlyByMonth = getMonthlyDividends();
    const months = Object.keys(monthlyByMonth).sort();
    const recentMonthly = months.length > 0 ? monthlyByMonth[months[months.length - 1]] : 0;
    const prevMonthly = months.length > 1 ? monthlyByMonth[months[months.length - 2]] : 0;

    // Performance
    document.getElementById('perf-locked-price').textContent = fmtCompact(data.btcLoan.startPrice);
    document.getElementById('perf-current-btc').textContent = fmtCompact(data.btcLoan.currentPrice);

    const btcChange = data.btcLoan.startPrice > 0 ?
        ((data.btcLoan.currentPrice - data.btcLoan.startPrice) / data.btcLoan.startPrice) * 100 : 0;
    const btcBadge = document.getElementById('perf-btc-badge');
    btcBadge.textContent = fmtPct(btcChange);
    btcBadge.className = `card-badge ${btcChange >= 0 ? 'badge-green' : 'badge-red'}`;

    const wheelTotalReturn = totalUnrealized + totalDividends;
    document.getElementById('perf-wheel-return').textContent = fmtCompact(Math.abs(wheelTotalReturn));
    document.getElementById('perf-wheel-return').className = `metric-value ${wheelTotalReturn >= 0 ? 'positive' : 'negative'}`;

    const returnOnLoan = data.btcLoan.initialLoan > 0 ? (wheelTotalReturn / data.btcLoan.initialLoan) * 100 : 0;
    document.getElementById('perf-return-pct').textContent = fmtPct(returnOnLoan);
    document.getElementById('perf-return-pct').className = `metric-value ${returnOnLoan >= 0 ? 'positive' : 'negative'}`;
    document.getElementById('return-progress').style.width = Math.min(100, Math.max(0, returnOnLoan + 50)) + '%';

    // Safety Score
    const collateralValue = data.btcLoan.collateral * data.btcLoan.currentPrice;
    const liquidationPrice = data.btcLoan.collateral > 0 ?
        data.btcLoan.loanOwed / (data.btcLoan.collateral * 0.83) : 0;
    const dropToLiq = data.btcLoan.currentPrice > 0 ?
        ((data.btcLoan.currentPrice - liquidationPrice) / data.btcLoan.currentPrice) * 100 : 0;
    const safetyScore = Math.min(100, Math.max(0, dropToLiq * 2));

    const safetyBadge = document.getElementById('safety-badge');
    if (safetyScore >= 70) {
        safetyBadge.textContent = 'Safe';
        safetyBadge.className = 'card-badge badge-green';
    } else if (safetyScore >= 40) {
        safetyBadge.textContent = 'Caution';
        safetyBadge.className = 'card-badge badge-yellow';
    } else {
        safetyBadge.textContent = 'Risk';
        safetyBadge.className = 'card-badge badge-red';
    }

    document.getElementById('safety-score-value').textContent = safetyScore.toFixed(0);
    document.getElementById('safety-score-value').className = `gauge-value ${safetyScore >= 70 ? 'positive' : safetyScore >= 40 ? 'warning' : 'negative'}`;
    document.getElementById('safety-marker').style.left = (100 - safetyScore) + '%';
    document.getElementById('drop-to-liq').textContent = dropToLiq.toFixed(1) + '%';
    document.getElementById('drop-to-liq').className = `metric-value ${dropToLiq >= 30 ? 'positive' : dropToLiq >= 15 ? 'warning' : 'negative'}`;

    const monthlyInterest = (data.btcLoan.loanOwed * (data.btcLoan.interestRate / 100)) / 12;
    const weeklyInterest = monthlyInterest / 4;
    const netPositiveWeekly = hy.totalDividends - weeklyInterest;

    document.getElementById('net-positive-weekly').textContent = fmt(netPositiveWeekly, 2);
    document.getElementById('net-positive-weekly').className = `metric-value ${netPositiveWeekly >= 0 ? 'positive' : 'negative'}`;

    const interestAsPctOfDiv = recentMonthly > 0 ? (monthlyInterest / recentMonthly) * 100 : 0;
    document.getElementById('interest-div-pct').textContent = interestAsPctOfDiv.toFixed(0) + '%';
    const interestProgress = document.getElementById('interest-progress');
    interestProgress.style.width = Math.min(100, interestAsPctOfDiv) + '%';
    interestProgress.className = `progress-fill ${interestAsPctOfDiv <= 50 ? 'green' : interestAsPctOfDiv <= 75 ? 'yellow' : 'red'}`;

    // Income
    document.getElementById('income-weekly').textContent = fmt(getWeeklyDividends(), 2);
    document.getElementById('income-monthly').textContent = fmt(recentMonthly, 2);

    const monthlyTrend = document.getElementById('monthly-trend');
    if (prevMonthly > 0) {
        const momChange = ((recentMonthly - prevMonthly) / prevMonthly) * 100;
        monthlyTrend.textContent = fmtPct(momChange);
        monthlyTrend.className = momChange >= 0 ? 'positive' : 'negative';
    }

    const projectedRate = hy.totalDividends * 52 + stab.totalDividends * 12 + gr.totalDividends * 4;
    const dailyRate = projectedRate / 365;

    document.getElementById('income-annual').textContent = fmtCompact(projectedRate);
    document.getElementById('income-daily').textContent = fmt(dailyRate, 2);

    const runRateYield = totalCostBasis > 0 ? (projectedRate / totalCostBasis) * 100 : 0;
    document.getElementById('run-rate-yield').textContent = runRateYield.toFixed(1) + '%';
    document.getElementById('yield-progress').style.width = Math.min(100, runRateYield * 2) + '%';

    // Category breakdown
    const totalProjectedDiv = hy.totalDividends * 52 + stab.totalDividends * 12 + gr.totalDividends * 4;
    const hyPct = totalProjectedDiv > 0 ? (hy.totalDividends * 52 / totalProjectedDiv) * 100 : 0;
    const stabPct = totalProjectedDiv > 0 ? (stab.totalDividends * 12 / totalProjectedDiv) * 100 : 0;
    const grPct = totalProjectedDiv > 0 ? (gr.totalDividends * 4 / totalProjectedDiv) * 100 : 0;

    document.getElementById('cat-hy').style.width = hyPct + '%';
    document.getElementById('cat-stab').style.width = stabPct + '%';
    document.getElementById('cat-growth').style.width = grPct + '%';
    document.getElementById('cat-hy-pct').textContent = hyPct.toFixed(0) + '%';
    document.getElementById('cat-stab-pct').textContent = stabPct.toFixed(0) + '%';
    document.getElementById('cat-growth-pct').textContent = grPct.toFixed(0) + '%';

    // Section breakdown
    document.getElementById('sect-hy-value').textContent = fmtCompact(hy.totalValue);
    document.getElementById('sect-stab-value').textContent = fmtCompact(stab.totalValue);
    document.getElementById('sect-growth-value').textContent = fmtCompact(gr.totalValue);

    // Benchmarks
    document.getElementById('bench-btc-change').textContent = fmtPct(btcChange);
    document.getElementById('bench-btc-change').className = `benchmark-value ${btcChange >= 0 ? 'positive' : 'negative'}`;
    document.getElementById('bench-run-rate').textContent = runRateYield.toFixed(1) + '%';

    const payoffProgress = data.btcLoan.initialLoan > 0 ? (totalDividends / data.btcLoan.initialLoan) * 100 : 0;
    document.getElementById('bench-payoff').textContent = payoffProgress.toFixed(1) + '%';

    const daysToPayoff = dailyRate > 0 ? Math.ceil((data.btcLoan.loanOwed - totalDividends) / dailyRate) : Infinity;
    document.getElementById('bench-days-payoff').textContent = daysToPayoff < 10000 ? daysToPayoff + ' days' : 'N/A';

    const momGrowth = prevMonthly > 0 ? ((recentMonthly - prevMonthly) / prevMonthly) * 100 : 0;
    document.getElementById('bench-mom-growth').textContent = fmtPct(momGrowth);
    document.getElementById('bench-mom-growth').className = `benchmark-value ${momGrowth >= 0 ? 'positive' : 'negative'}`;

    const last3Months = months.slice(-3);
    const avg3Mo = last3Months.length > 0 ?
        last3Months.reduce((sum, m) => sum + monthlyByMonth[m], 0) / last3Months.length : 0;
    document.getElementById('bench-3mo-avg').textContent = fmt(avg3Mo, 2);

    // Insights
    renderInsights(wheelTotalReturn, btcChange, momGrowth, monthlyInterest, dailyRate);

    updateDividendTickerOptions();
}

function renderInsights(wheelReturn, btcChange, momGrowth, monthlyInterest, dailyRate) {
    const insights = [];

    if (momGrowth > 20) {
        insights.push({
            type: 'success',
            text: `Your monthly dividends grew ${momGrowth.toFixed(0)}% month over month`
        });
    } else if (momGrowth < -10) {
        insights.push({
            type: 'warning',
            text: `Monthly dividends decreased ${Math.abs(momGrowth).toFixed(0)}% from last month`
        });
    }

    if (wheelReturn > 0 && btcChange > 0 && (wheelReturn / data.btcLoan.initialLoan * 100) > btcChange) {
        const outperformance = (wheelReturn / data.btcLoan.initialLoan * 100) - btcChange;
        insights.push({
            type: 'success',
            text: `Your wheel is outperforming BTC by ${outperformance.toFixed(1)}% since loan lock`
        });
    }

    const daysToInterest = monthlyInterest > 0 && dailyRate > 0 ? Math.ceil(monthlyInterest / dailyRate) : 0;
    if (daysToInterest > 0 && daysToInterest <= 30) {
        insights.push({
            type: 'success',
            text: `You cover monthly interest in ${daysToInterest} days of dividends`
        });
    }

    const totalDivs = data.dividendsLog.reduce((sum, e) => sum + e.amount, 0);
    const payoffPct = data.btcLoan.loanOwed > 0 ? (totalDivs / data.btcLoan.loanOwed) * 100 : 0;
    if (payoffPct >= 10) {
        insights.push({
            type: 'info',
            text: `You've earned ${payoffPct.toFixed(1)}% of your loan in dividends`
        });
    }

    if (insights.length === 0) {
        insights.push({
            type: 'info',
            text: 'Keep logging dividends to unlock more insights'
        });
    }

    document.getElementById('insights-container').innerHTML = insights.map(i =>
        `<div class="insight-box ${i.type}">${i.text}</div>`
    ).join('');
}

// ==========================================
// CHARTS
// ==========================================

function initCharts() {
    // Dividend Chart
    const divCtx = document.getElementById('dividendChart').getContext('2d');
    dividendChart = new Chart(divCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                { label: 'Monthly Dividends', data: [], borderColor: '#3fb950', backgroundColor: 'rgba(63, 185, 80, 0.1)', fill: true, tension: 0.3, pointRadius: 4 },
                { label: '3-Month Avg', data: [], borderColor: '#58a6ff', borderDash: [5, 5], fill: false, tension: 0.3, pointRadius: 0 },
                { label: 'Forecast', data: [], borderColor: '#8b949e', borderDash: [2, 2], fill: false, tension: 0, pointRadius: 0 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: true, position: 'top', labels: { color: '#8b949e', boxWidth: 12 } } },
            scales: {
                x: { grid: { color: '#21262d' }, ticks: { color: '#8b949e' } },
                y: { grid: { color: '#21262d' }, ticks: { color: '#8b949e', callback: value => '$' + value } }
            }
        }
    });

    // Interest Chart
    const intCtx = document.getElementById('interestChart').getContext('2d');
    interestChart = new Chart(intCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'APR %', data: [], borderColor: '#f78166', backgroundColor: 'rgba(247, 129, 102, 0.1)', fill: true, tension: 0.3 }] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: '#21262d' }, ticks: { color: '#8b949e' } },
                y: { grid: { color: '#21262d' }, ticks: { color: '#8b949e', callback: value => value + '%' } }
            }
        }
    });

    // Sparklines
    const weeklyCtx = document.getElementById('weeklySparkline').getContext('2d');
    weeklySparkline = new Chart(weeklyCtx, {
        type: 'bar',
        data: { labels: [], datasets: [{ data: [], backgroundColor: 'rgba(63, 185, 80, 0.6)', borderRadius: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } }
    });

    const monthlyCtx = document.getElementById('monthlySparkline').getContext('2d');
    monthlySparkline = new Chart(monthlyCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ data: [], borderColor: '#58a6ff', backgroundColor: 'rgba(88, 166, 255, 0.2)', fill: true, tension: 0.4, pointRadius: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } }
    });

    updateDividendChart();
    updateInterestChart();
    updateSparklines();
}

function updateDividendChart() {
    const monthlyByMonth = getMonthlyDividends();
    const months = Object.keys(monthlyByMonth).sort();
    const values = months.map(m => monthlyByMonth[m]);

    const movingAvg = values.map((_, idx) => idx < 2 ? null : (values[idx] + values[idx - 1] + values[idx - 2]) / 3);
    const regression = linearRegression(values);
    const forecastValues = values.map((_, idx) => regression.intercept + regression.slope * idx);

    const forecastMonths = [...months];
    for (let i = 1; i <= 2; i++) {
        if (months.length > 0) {
            const lastMonth = new Date(months[months.length - 1] + '-01');
            lastMonth.setMonth(lastMonth.getMonth() + i);
            forecastMonths.push(lastMonth.toISOString().substring(0, 7));
            forecastValues.push(regression.intercept + regression.slope * (values.length - 1 + i));
        }
    }

    dividendChart.data.labels = forecastMonths.map(m => {
        const date = new Date(m + '-01');
        return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    });
    dividendChart.data.datasets[0].data = [...values, null, null];
    dividendChart.data.datasets[1].data = [...movingAvg, null, null];
    dividendChart.data.datasets[2].data = forecastValues;
    dividendChart.update();
}

function updateInterestChart() {
    const entries = data.interestTracking.sort((a, b) => new Date(a.date) - new Date(b.date));
    interestChart.data.labels = entries.map(e => new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    interestChart.data.datasets[0].data = entries.map(e => e.apr);
    interestChart.update();
}

function updateSparklines() {
    const dailyData = getDailyDividends(14);
    weeklySparkline.data.labels = dailyData.map((_, i) => i);
    weeklySparkline.data.datasets[0].data = dailyData;
    weeklySparkline.update();

    const monthlyByMonth = getMonthlyDividends();
    const months = Object.keys(monthlyByMonth).sort().slice(-6);
    monthlySparkline.data.labels = months;
    monthlySparkline.data.datasets[0].data = months.map(m => monthlyByMonth[m]);
    monthlySparkline.update();
}

// ==========================================
// IMPORT FUNCTIONALITY
// ==========================================

function setupDragDrop() {
    const dropZone = document.getElementById('drop-zone');

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) handleFileImport({ target: { files } });
    });
}

function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'csv') {
        importCSV(file);
    } else if (ext === 'xlsx' || ext === 'xls') {
        importExcel(file);
    } else {
        alert('Unsupported file format. Please use CSV or XLSX.');
    }
}

function importCSV(file) {
    Papa.parse(file, {
        header: true,
        complete: (results) => {
            processImportedData(results.data);
        },
        error: (err) => {
            alert('Error parsing CSV: ' + err.message);
        }
    });
}

function importExcel(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const workbook = XLSX.read(e.target.result, { type: 'binary' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet);
            processImportedData(jsonData);
        } catch (err) {
            alert('Error parsing Excel file: ' + err.message);
        }
    };
    reader.readAsBinaryString(file);
}

function processImportedData(rows) {
    // Detect data type and import accordingly
    if (rows.length === 0) {
        alert('No data found in file');
        return;
    }

    const firstRow = rows[0];
    const keys = Object.keys(firstRow).map(k => k.toLowerCase());

    // Detect dividend data
    if (keys.some(k => k.includes('dividend') || k.includes('amount'))) {
        importDividendData(rows);
    }
    // Detect position data
    else if (keys.some(k => k.includes('ticker') || k.includes('symbol'))) {
        importPositionData(rows);
    } else {
        alert('Could not detect data type. Please ensure your file has headers like "ticker", "dividend", or "amount".');
    }
}

function importDividendData(rows) {
    let imported = 0;
    rows.forEach(row => {
        const keys = Object.keys(row);
        const dateKey = keys.find(k => k.toLowerCase().includes('date'));
        const tickerKey = keys.find(k => k.toLowerCase().includes('ticker') || k.toLowerCase().includes('symbol'));
        const amountKey = keys.find(k => k.toLowerCase().includes('amount') || k.toLowerCase().includes('dividend'));

        if (dateKey && tickerKey && amountKey) {
            const date = row[dateKey];
            const ticker = row[tickerKey];
            const amount = parseFloat(row[amountKey]);

            if (date && ticker && !isNaN(amount)) {
                data.dividendsLog.push({
                    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
                    date: formatDateForImport(date),
                    ticker: ticker.toUpperCase(),
                    amount: amount,
                    notes: 'Imported'
                });
                imported++;
            }
        }
    });

    alert(`Imported ${imported} dividend entries`);
    renderAll();
    saveData();
}

function importPositionData(rows) {
    const category = prompt('Import to which category? Enter: highYield, stabilizers, or growth');
    if (!['highYield', 'stabilizers', 'growth'].includes(category)) {
        alert('Invalid category');
        return;
    }

    let imported = 0;
    rows.forEach(row => {
        const keys = Object.keys(row);
        const tickerKey = keys.find(k => k.toLowerCase().includes('ticker') || k.toLowerCase().includes('symbol'));
        const sharesKey = keys.find(k => k.toLowerCase().includes('shares') || k.toLowerCase().includes('quantity'));
        const priceKey = keys.find(k => k.toLowerCase().includes('price'));
        const costKey = keys.find(k => k.toLowerCase().includes('cost'));

        if (tickerKey) {
            data[category].push({
                ticker: row[tickerKey].toUpperCase(),
                shares: parseFloat(row[sharesKey]) || 0,
                price: parseFloat(row[priceKey]) || 0,
                costBasis: parseFloat(row[costKey]) || 0,
                divPerShare: 0,
                frequency: category === 'highYield' ? 'Weekly' : category === 'stabilizers' ? 'Monthly' : 'Quarterly'
            });
            imported++;
        }
    });

    alert(`Imported ${imported} positions to ${category}`);
    renderAll();
    saveData();
}

function formatDateForImport(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toISOString().split('T')[0];
}

function openGoogleSheetsImport() {
    if (!canAccessFeature('standard')) {
        openModal('pricing-modal');
        return;
    }
    openModal('gsheets-modal');
}

async function importGoogleSheets() {
    const url = document.getElementById('gsheets-url').value;
    if (!url) {
        alert('Please enter a Google Sheets URL');
        return;
    }

    // Extract sheet ID and convert to CSV export URL
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
        alert('Invalid Google Sheets URL');
        return;
    }

    const sheetId = match[1];
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

    try {
        const response = await fetch(csvUrl);
        const text = await response.text();

        Papa.parse(text, {
            header: true,
            complete: (results) => {
                processImportedData(results.data);
                closeModal('gsheets-modal');
            }
        });
    } catch (err) {
        alert('Error fetching Google Sheets. Make sure the sheet is publicly accessible.');
    }
}

function openBrokerImport() {
    if (!canAccessFeature('pro')) {
        openModal('pricing-modal');
        return;
    }
    alert('Broker import coming soon! For now, export your data from your broker as CSV and import that.');
}

// ==========================================
// EXPORT FUNCTIONALITY
// ==========================================

function exportDividendHistory() {
    const csv = Papa.unparse(data.dividendsLog.map(d => ({
        Date: d.date,
        Ticker: d.ticker,
        Amount: d.amount,
        Notes: d.notes || ''
    })));

    downloadFile(csv, 'btcloantracker-dividends.csv', 'text/csv');
}

function exportIncomeReport() {
    if (!canAccessFeature('standard')) {
        openModal('pricing-modal');
        return;
    }

    const monthlyByMonth = getMonthlyDividends();
    const months = Object.keys(monthlyByMonth).sort();

    const report = months.map(month => ({
        Month: month,
        'Total Dividends': monthlyByMonth[month].toFixed(2),
        'Ticker Breakdown': data.dividendsLog
            .filter(d => d.date.startsWith(month))
            .reduce((acc, d) => {
                acc[d.ticker] = (acc[d.ticker] || 0) + d.amount;
                return acc;
            }, {})
    }));

    const csv = Papa.unparse(report.map(r => ({
        Month: r.Month,
        'Total Dividends': r['Total Dividends'],
        'Breakdown': Object.entries(r['Ticker Breakdown']).map(([t, a]) => `${t}: $${a.toFixed(2)}`).join('; ')
    })));

    downloadFile(csv, 'btcloantracker-income-report.csv', 'text/csv');
}

function exportWheelLog() {
    if (!canAccessFeature('standard')) {
        openModal('pricing-modal');
        return;
    }

    const allPositions = [
        ...data.highYield.map(s => ({ ...s, category: 'High Yield Weekly' })),
        ...data.stabilizers.map(s => ({ ...s, category: 'Stabilizers Monthly' })),
        ...data.growth.map(s => ({ ...s, category: 'Growth Quarterly' }))
    ];

    const csv = Papa.unparse(allPositions.map(p => {
        const m = calcStockMetrics(p);
        return {
            Category: p.category,
            Ticker: p.ticker,
            Shares: p.shares,
            Price: p.price.toFixed(2),
            'Market Value': m.marketValue.toFixed(2),
            'Cost Basis': p.costBasis.toFixed(2),
            'Unrealized G/L': m.unrealized.toFixed(2),
            'Div/Share': p.divPerShare.toFixed(2),
            'Period Dividend': m.periodDividends.toFixed(2),
            'Total Return': m.totalReturn.toFixed(2)
        };
    }));

    downloadFile(csv, 'btcloantracker-wheel-log.csv', 'text/csv');
}

function exportLoanProjections() {
    if (!canAccessFeature('pro')) {
        openModal('pricing-modal');
        return;
    }

    const loan = data.btcLoan;
    const totalDivs = data.dividendsLog.reduce((s, d) => s + d.amount, 0);
    const monthlyByMonth = getMonthlyDividends();
    const months = Object.keys(monthlyByMonth).sort();
    const avgMonthly = months.length > 0 ? months.reduce((s, m) => s + monthlyByMonth[m], 0) / months.length : 0;
    const monthlyInterest = (loan.loanOwed * (loan.interestRate / 100)) / 12;

    const projections = [];
    let remaining = loan.loanOwed - totalDivs;
    let month = 0;

    while (remaining > 0 && month < 120) {
        month++;
        remaining = remaining + monthlyInterest - avgMonthly;
        projections.push({
            Month: month,
            'Remaining Loan': Math.max(0, remaining).toFixed(2),
            'Cumulative Interest': (monthlyInterest * month).toFixed(2),
            'Cumulative Dividends': (avgMonthly * month + totalDivs).toFixed(2)
        });
    }

    const csv = Papa.unparse(projections);
    downloadFile(csv, 'btcloantracker-loan-projections.csv', 'text/csv');
}

function exportTaxCSV() {
    if (!canAccessFeature('standard')) {
        openModal('pricing-modal');
        return;
    }

    const year = new Date().getFullYear();
    const taxData = data.dividendsLog
        .filter(d => d.date.startsWith(year.toString()))
        .map(d => ({
            'Payment Date': d.date,
            'Security': d.ticker,
            'Dividend Amount': d.amount.toFixed(2),
            'Tax Year': year
        }));

    const csv = Papa.unparse(taxData);
    downloadFile(csv, `btcloantracker-tax-${year}.csv`, 'text/csv');
}

async function exportPDFSnapshot() {
    if (!canAccessFeature('pro')) {
        openModal('pricing-modal');
        return;
    }

    try {
        // Switch to dashboard tab
        switchTab('dashboard');

        // Wait for render
        await new Promise(resolve => setTimeout(resolve, 500));

        const dashboard = document.getElementById('dashboard');
        const canvas = await html2canvas(dashboard, {
            backgroundColor: '#0d1117',
            scale: 2
        });

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('l', 'mm', 'a4');
        const imgData = canvas.toDataURL('image/png');

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pageWidth - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, Math.min(imgHeight, pageHeight - 20));
        pdf.save('btcloantracker-dashboard.pdf');

    } catch (err) {
        alert('Error generating PDF: ' + err.message);
    }
}

function exportAllData() {
    const exportData = { data, settings, exportDate: new Date().toISOString() };
    const json = JSON.stringify(exportData, null, 2);
    downloadFile(json, 'btcloantracker-backup.json', 'application/json');
}

function importJSONData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.data) {
                data = imported.data;
                if (imported.settings) settings = imported.settings;
                saveData();
                saveSettings();
                location.reload();
            } else {
                alert('Invalid backup file format');
            }
        } catch (err) {
            alert('Error importing data: ' + err.message);
        }
    };
    reader.readAsText(file);
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// ==========================================
// SETTINGS & API
// ==========================================

function saveApiKey() {
    settings.finnhubApiKey = document.getElementById('finnhub-api-key').value;
    saveSettings();
    alert('API key saved!');
}

async function testApiKey() {
    const apiKey = document.getElementById('finnhub-api-key').value;
    if (!apiKey) {
        alert('Please enter an API key first');
        return;
    }

    try {
        const response = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${apiKey}`);
        const data = await response.json();

        if (data.c) {
            document.getElementById('api-status').textContent = 'Connected';
            document.getElementById('api-status').className = 'card-badge badge-green';
            alert('API connection successful! AAPL price: $' + data.c);
        } else {
            throw new Error('Invalid response');
        }
    } catch (err) {
        document.getElementById('api-status').textContent = 'Error';
        document.getElementById('api-status').className = 'card-badge badge-red';
        alert('API connection failed. Please check your API key.');
    }
}

function saveSettings() {
    settings.refreshInterval = parseInt(document.getElementById('refresh-interval').value) || 0;
    settings.autoRefreshBtc = document.getElementById('auto-refresh-btc').checked;
    settings.autoRefreshStocks = document.getElementById('auto-refresh-stocks').checked;
    localStorage.setItem('btcloantracker-settings', JSON.stringify(settings));
}

function loadSettings() {
    const saved = localStorage.getItem('btcloantracker-settings');
    if (saved) {
        settings = { ...settings, ...JSON.parse(saved) };
        document.getElementById('finnhub-api-key').value = settings.finnhubApiKey || '';
        document.getElementById('refresh-interval').value = settings.refreshInterval;
        document.getElementById('auto-refresh-btc').checked = settings.autoRefreshBtc;
        document.getElementById('auto-refresh-stocks').checked = settings.autoRefreshStocks;
    }
}

function clearAllData() {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
        localStorage.removeItem('btcloantracker-data');
        localStorage.removeItem('btcloantracker-settings');
        localStorage.removeItem('btcloantracker-user');
        location.reload();
    }
}

// ==========================================
// AUTHENTICATION & SUBSCRIPTION
// ==========================================

function loadUser() {
    const saved = localStorage.getItem('btcloantracker-user');
    if (saved) {
        currentUser = JSON.parse(saved);
        userTier = currentUser.tier || 'free';
        updateUserUI();
    }
}

function updateUserUI() {
    const badge = document.getElementById('user-tier-badge');
    const loginBtn = document.getElementById('login-btn');

    if (currentUser) {
        badge.textContent = userTier.charAt(0).toUpperCase() + userTier.slice(1);
        badge.className = `user-tier tier-${userTier}`;
        loginBtn.textContent = currentUser.email.split('@')[0];
        loginBtn.onclick = () => handleLogout();
    } else {
        badge.textContent = 'Free';
        badge.className = 'user-tier tier-free';
        loginBtn.textContent = 'Log In';
        loginBtn.onclick = () => openModal('auth-modal');
    }

    checkTierGates();
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        alert('Please enter email and password');
        return;
    }

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const user = await response.json();
            currentUser = user;
            userTier = user.tier;
            localStorage.setItem('btcloantracker-user', JSON.stringify(user));
            updateUserUI();
            closeModal('auth-modal');
        } else {
            // Demo mode: create local user
            currentUser = { email, tier: 'free' };
            localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
            updateUserUI();
            closeModal('auth-modal');
            alert('Demo mode: Logged in locally. Connect backend for full auth.');
        }
    } catch (err) {
        // Demo mode fallback
        currentUser = { email, tier: 'free' };
        localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
        updateUserUI();
        closeModal('auth-modal');
    }
}

async function handleSignup() {
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;

    if (!email || !password) {
        alert('Please enter email and password');
        return;
    }

    if (password !== confirm) {
        alert('Passwords do not match');
        return;
    }

    if (password.length < 8) {
        alert('Password must be at least 8 characters');
        return;
    }

    try {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const user = await response.json();
            currentUser = user;
            userTier = user.tier;
            localStorage.setItem('btcloantracker-user', JSON.stringify(user));
            updateUserUI();
            closeModal('auth-modal');
        } else {
            // Demo mode
            currentUser = { email, tier: 'free' };
            localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
            updateUserUI();
            closeModal('auth-modal');
            alert('Demo mode: Account created locally. Connect backend for full auth.');
        }
    } catch (err) {
        currentUser = { email, tier: 'free' };
        localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
        updateUserUI();
        closeModal('auth-modal');
    }
}

function handleLogout() {
    if (confirm('Log out?')) {
        currentUser = null;
        userTier = 'free';
        localStorage.removeItem('btcloantracker-user');
        updateUserUI();
    }
}

async function subscribe(plan) {
    if (!currentUser) {
        openModal('auth-modal');
        return;
    }

    // Show loading state
    const buttons = document.querySelectorAll('.pricing-card button');
    buttons.forEach(btn => btn.disabled = true);

    try {
        console.log('Creating checkout session for:', currentUser.email, plan);

        const response = await fetch('/api/create-checkout-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan, email: currentUser.email })
        });

        const data = await response.json();
        console.log('Checkout response:', data);

        if (response.ok && data.url) {
            // Redirect to Stripe checkout
            console.log('Redirecting to Stripe:', data.url);
            window.location.href = data.url;
        } else {
            // Show error from server
            const errorMsg = data.error || 'Failed to create checkout session';
            console.error('Checkout error:', errorMsg);
            alert('Error: ' + errorMsg + '\n\nFalling back to demo mode.');

            // Demo mode fallback
            if (confirm(`Demo mode: Upgrade to ${plan} plan? (Click OK to simulate)`)) {
                currentUser.tier = plan;
                userTier = plan;
                localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
                updateUserUI();
                closeModal('pricing-modal');
                alert(`Upgraded to ${plan}!`);
            }
        }
    } catch (err) {
        console.error('Subscribe error:', err);
        alert('Network error: ' + err.message + '\n\nFalling back to demo mode.');

        // Demo mode fallback
        if (confirm(`Demo mode: Upgrade to ${plan} plan?`)) {
            currentUser.tier = plan;
            userTier = plan;
            localStorage.setItem('btcloantracker-user', JSON.stringify(currentUser));
            updateUserUI();
            closeModal('pricing-modal');
        }
    } finally {
        // Re-enable buttons
        buttons.forEach(btn => btn.disabled = false);
    }
}

function canAccessFeature(requiredTier) {
    const tiers = ['free', 'standard', 'pro'];
    const userLevel = tiers.indexOf(userTier);
    const requiredLevel = tiers.indexOf(requiredTier);
    return userLevel >= requiredLevel;
}

function checkTierGates() {
    document.querySelectorAll('.tier-gate').forEach(el => {
        const requiredTier = el.dataset.tier;
        if (!canAccessFeature(requiredTier)) {
            el.classList.add('disabled');
            el.onclick = () => openModal('pricing-modal');
        } else {
            el.classList.remove('disabled');
        }
    });
}

// ==========================================
// DATA PERSISTENCE
// ==========================================

function saveData() {
    localStorage.setItem('btcloantracker-data', JSON.stringify(data));
}

function loadData() {
    const saved = localStorage.getItem('btcloantracker-data');
    if (saved) {
        data = JSON.parse(saved);

        // Sync form fields
        document.getElementById('btc-current-price').value = data.btcLoan.currentPrice;
        document.getElementById('btc-start-date').value = data.btcLoan.startDate;
        document.getElementById('btc-start-price').value = data.btcLoan.startPrice;
        document.getElementById('btc-initial-loan').value = data.btcLoan.initialLoan;
        document.getElementById('btc-loan-owed').value = data.btcLoan.loanOwed;
        document.getElementById('btc-collateral').value = data.btcLoan.collateral;
        document.getElementById('btc-interest-rate').value = data.btcLoan.interestRate;
        document.getElementById('btc-unapplied-usdc').value = data.btcLoan.unappliedUsdc;
    }
}

// ==========================================
// RENDER ALL
// ==========================================

function renderAll() {
    renderHighYield();
    renderStabilizers();
    renderGrowth();
    renderDividendsLog();
    renderLoanMetrics();
    renderInterestTable();
    renderDashboard();

    if (dividendChart) {
        updateDividendChart();
        updateSparklines();
    }
    if (interestChart) updateInterestChart();
}
