import React, { useCallback, useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import analyticsService from '../services/analytics.service';
import Navbar from './Navbar';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const isNumericRecord = (value, { integerValues = false } = {}) => (
  value && typeof value === 'object' && !Array.isArray(value)
  && Object.values(value).every((item) => (
    typeof item === 'number' && Number.isFinite(item) && item >= 0
    && (!integerValues || Number.isInteger(item))
  ))
);

const validateAnalytics = (value) => {
  const requiredNumbers = [
    'totalTrips',
    'completedTrips',
    'upcomingTrips',
    'averageTripDurationDays',
    'totalBudgetAllocated',
    'totalSpentAllTrips',
  ];
  if (!value || requiredNumbers.some((key) => (
    typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0
  )) || !Number.isInteger(value.totalTrips)
      || !Number.isInteger(value.completedTrips)
      || !Number.isInteger(value.upcomingTrips)
      || !isNumericRecord(value.categoryExpenses)
      || !isNumericRecord(value.monthlyExpenses)
      || !isNumericRecord(value.topDestinations, { integerValues: true })
      || !Array.isArray(value.tripComparisons)
      || value.tripComparisons.some((trip) => (
        !trip || typeof trip.tripTitle !== 'string'
        || typeof trip.budget !== 'number' || !Number.isFinite(trip.budget) || trip.budget < 0
        || typeof trip.totalSpent !== 'number' || !Number.isFinite(trip.totalSpent) || trip.totalSpent < 0
      ))) {
    throw new Error('Analytics data is incomplete or invalid.');
  }
  return value;
};

const AnalyticsDashboard = () => {
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const textColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await analyticsService.getUserAnalytics();
      setData(validateAnalytics(res.data));
    } catch (err) {
      setData(null);
      setError(err.response?.data?.message || err.message || 'Unable to load analytics data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="page-root">
        <Navbar />
        <div className="page-content">
          <div className="loading-spinner" role="status">Loading analytics...</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-root">
        <Navbar />
        <div className="page-content">
          <div className="alert alert-error" role="alert">{error || 'No analytics data is available.'}</div>
          <button type="button" className="btn btn-outline btn-auto" onClick={fetchAnalytics}>Retry</button>
        </div>
      </div>
    );
  }

  const categoryLabels = Object.keys(data.categoryExpenses || {});
  const categoryValues = Object.values(data.categoryExpenses || {});

  const categoryChartData = {
    labels: categoryLabels,
    datasets: [
      {
        label: 'Expenses (₹)',
        data: categoryValues,
        backgroundColor: [
          '#1e3a8a',
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
          '#ec4899',
        ],
        borderWidth: 1,
      },
    ],
  };

  const tripTitles = (data.tripComparisons || []).map((t) => t.tripTitle);
  const tripBudgets = (data.tripComparisons || []).map((t) => t.budget);
  const tripSpents = (data.tripComparisons || []).map((t) => t.totalSpent);

  const budgetVsSpentData = {
    labels: tripTitles,
    datasets: [
      {
        label: 'Allocated Budget (₹)',
        data: tripBudgets,
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
      },
      {
        label: 'Total Spent (₹)',
        data: tripSpents,
        backgroundColor: 'rgba(239, 68, 68, 0.7)',
      },
    ],
  };

  const monthLabels = Object.keys(data.monthlyExpenses || {});
  const monthValues = Object.values(data.monthlyExpenses || {});
  const destinations = Object.entries(data.topDestinations || {})
    .sort(([nameA, countA], [nameB, countB]) => countB - countA || nameA.localeCompare(nameB));

  const monthlyTrendData = {
    labels: monthLabels,
    datasets: [
      {
        label: 'Monthly Spending (₹)',
        data: monthValues,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const destinationChartData = {
    labels: destinations.map(([name]) => name),
    datasets: [{
      label: 'Trips',
      data: destinations.map(([, count]) => count),
      backgroundColor: '#0f766e',
    }],
  };

  return (
    <div className="page-root">
      <Navbar />
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">📊 Travel & Financial Analytics</h1>
            <p className="page-subtitle">Visual insight into your trip budgets, expenses, and travel patterns.</p>
          </div>
        </div>

        <div className="stats-row analytics-stats">
          <div className="stat-card">
            <div className="stat-number">{data.totalTrips}</div>
            <div className="stat-label">Total trips</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{data.completedTrips}</div>
            <div className="stat-label">Completed trips</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{data.upcomingTrips}</div>
            <div className="stat-label">Upcoming trips</div>
          </div>
          <div className="stat-card">
            <div className="stat-number analytics-stat-number">{INR_FORMATTER.format(data.totalBudgetAllocated)}</div>
            <div className="stat-label">Total planned budget</div>
          </div>
          <div className="stat-card">
            <div className="stat-number analytics-stat-number">{INR_FORMATTER.format(data.totalSpentAllTrips)}</div>
            <div className="stat-label">Total spent</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{data.averageTripDurationDays.toFixed(1)} days</div>
            <div className="stat-label">Average trip duration</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{destinations.length}</div>
            <div className="stat-label">Destinations visited or planned</div>
          </div>
        </div>

        <div className="analytics-chart-grid">
          <section className="section-card" aria-label="Spending by category chart">
            <h2 className="section-title">Spending by Category</h2>
            {categoryLabels.length === 0 ? (
              <p className="analytics-chart-empty">No categorized expenses have been recorded.</p>
            ) : (
              <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
              <Doughnut
                data={categoryChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: textColor, font: { family: 'Inter', size: 12 } }
                    }
                  }
                }}
              />
              </div>
            )}
          </section>

          <section className="section-card" aria-label="Budget compared with spending per trip">
            <h2 className="section-title">Budget vs Actual Spent per Trip</h2>
            {tripTitles.length === 0 ? (
              <p className="analytics-chart-empty">No trips are available for comparison.</p>
            ) : (
              <div style={{ height: '300px' }}>
              <Bar
                data={budgetVsSpentData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: textColor, font: { family: 'Inter', size: 12 } }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: textColor, font: { family: 'Inter' } },
                      grid: { color: gridColor }
                    },
                    y: {
                      ticks: {
                        color: textColor,
                        font: { family: 'Inter' },
                        callback: (value) => INR_FORMATTER.format(value),
                      },
                      grid: { color: gridColor }
                    }
                  }
                }}
              />
              </div>
            )}
          </section>

          <section className="section-card" aria-label="Monthly spending trend chart">
            <h2 className="section-title">Monthly Expenditure Trend</h2>
            {monthLabels.length === 0 ? (
              <p className="analytics-chart-empty">No dated expenses have been recorded.</p>
            ) : (
              <div style={{ height: '280px' }}>
              <Line
                data={monthlyTrendData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: textColor, font: { family: 'Inter', size: 12 } }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: textColor, font: { family: 'Inter' } },
                      grid: { color: gridColor }
                    },
                    y: {
                      ticks: { color: textColor, font: { family: 'Inter' }, callback: (value) => INR_FORMATTER.format(value) },
                      grid: { color: gridColor }
                    }
                  }
                }}
              />
              </div>
            )}
          </section>

          <section className="section-card" aria-label="Destination distribution chart">
            <h2 className="section-title">Destination Distribution</h2>
            {destinations.length === 0 ? (
              <p className="analytics-chart-empty">No destinations are available yet.</p>
            ) : (
              <div style={{ height: '300px' }}>
                <Bar
                  data={destinationChartData}
                  options={{
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      x: {
                        beginAtZero: true,
                        ticks: { color: textColor, precision: 0 },
                        grid: { color: gridColor },
                      },
                      y: {
                        ticks: { color: textColor },
                        grid: { color: gridColor },
                      },
                    },
                  }}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;

