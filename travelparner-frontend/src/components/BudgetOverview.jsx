import React, { useEffect, useState, useCallback } from 'react';
import { getBudgetPlanner } from '../services/travelGuide.service';

const CATEGORY_COLORS = {
  TRANSPORTATION: '#6366f1',
  ACCOMMODATION: '#8b5cf6',
  FOOD: '#ec4899',
  ACTIVITIES: '#10b981',
  OTHER: '#64748b',
};

const CATEGORY_ICONS = {
  TRANSPORTATION: '✈️',
  ACCOMMODATION: '🏨',
  FOOD: '🍽️',
  ACTIVITIES: '🎭',
  OTHER: '📦',
};

const BUDGET_CATEGORIES = Object.keys(CATEGORY_COLORS);
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const isMoney = (value, { allowNegative = false } = {}) => (
  typeof value === 'number' && Number.isFinite(value) && (allowNegative || value >= 0)
);

const amountsMatch = (left, right) => Math.abs(Number(left) - Number(right)) <= 0.011;

const validateBudgetSummary = (data) => {
  const amountFields = [
    'totalBudget',
    'estimatedTotal',
    'actualTotal',
    'remainingBudget',
    'forecastRemainingBudget',
    'budgetPerTraveller',
    'estimatedCostPerTraveller',
    'actualCostPerTraveller',
  ];
  if (!data || amountFields.some((field) => !isMoney(data[field], {
    allowNegative: field === 'remainingBudget' || field === 'forecastRemainingBudget',
  }))) {
    throw new Error('The budget service returned invalid amounts.');
  }
  if (!Number.isInteger(data.estimatedActivityCount) || data.estimatedActivityCount < 0
      || !data.categories || typeof data.categories !== 'object') {
    throw new Error('The budget service returned an incomplete breakdown.');
  }

  const categoryTotals = BUDGET_CATEGORIES.reduce((totals, category) => {
    const amounts = data.categories[category];
    if (!amounts || !isMoney(amounts.actualCost) || !isMoney(amounts.estimatedCost)) {
      throw new Error('The budget service returned an incomplete category.');
    }
    return {
      actual: totals.actual + Number(amounts.actualCost),
      estimated: totals.estimated + Number(amounts.estimatedCost),
    };
  }, { actual: 0, estimated: 0 });

  if (!amountsMatch(categoryTotals.actual, data.actualTotal)
      || !amountsMatch(categoryTotals.estimated, data.estimatedTotal)
      || !amountsMatch(Number(data.totalBudget) - Number(data.actualTotal), data.remainingBudget)
      || !amountsMatch(Number(data.totalBudget) - Number(data.estimatedTotal), data.forecastRemainingBudget)) {
    throw new Error('The budget totals do not match the category breakdown.');
  }

  return data;
};

export default function BudgetOverview({ tripId }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getBudgetPlanner(tripId);
      setSummary(validateBudgetSummary(result));
    } catch (requestError) {
      setSummary(null);
      setError(requestError.response?.data?.message || requestError.message || 'Could not load budget planner data.');
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="budget-loading" role="status">Loading budget data...</div>;
  if (error) {
    return (
      <div>
        <div className="alert alert-error" role="alert">{error}</div>
        <button type="button" className="btn btn-outline btn-auto" onClick={load}>Retry</button>
      </div>
    );
  }
  if (!summary) return null;

  const {
    totalBudget,
    estimatedTotal,
    actualTotal,
    remainingBudget,
    forecastRemainingBudget,
    budgetPerTraveller,
    estimatedCostPerTraveller,
    actualCostPerTraveller,
    estimatedActivityCount,
    categories,
  } = summary;
  const overBudget = Number(remainingBudget) < 0;
  const pct = Number(totalBudget) > 0
    ? (Number(actualTotal) / Number(totalBudget)) * 100
    : Number(actualTotal) > 0 ? 100 : 0;
  const progressWidth = Math.min(pct, 100);

  return (
    <div className="budget-overview">
      {/* Header cards */}
      <div className="budget-cards">
        <div className="budget-card budget-card--total">
          <div className="budget-card__label">Total Budget</div>
          <div className="budget-card__value">{currency.format(Number(totalBudget))}</div>
        </div>
        <div className="budget-card budget-card--spent">
          <div className="budget-card__label">Total Spent</div>
          <div className="budget-card__value">{currency.format(Number(actualTotal))}</div>
        </div>
        <div className={`budget-card ${overBudget ? 'budget-card--over' : 'budget-card--remaining'}`}>
          <div className="budget-card__label">{overBudget ? 'Over Budget By' : 'Remaining'}</div>
          <div className="budget-card__value">{currency.format(Math.abs(Number(remainingBudget)))}</div>
        </div>
        <div className="budget-card budget-card--total">
          <div className="budget-card__label">Budget per Traveller</div>
          <div className="budget-card__value">{currency.format(Number(budgetPerTraveller))}</div>
        </div>
      </div>
      <p className="text-muted">
        Itinerary estimate: {currency.format(Number(estimatedTotal))}
        {' · '}Estimated per traveller: {currency.format(Number(estimatedCostPerTraveller))}
        {' · '}Actual per traveller: {currency.format(Number(actualCostPerTraveller))}
        {' · '}Forecast remaining: {currency.format(Number(forecastRemainingBudget))}
      </p>
      {estimatedActivityCount === 0 && (
        <p className="alert alert-info" role="note">No itinerary cost estimates have been entered yet.</p>
      )}

      {/* Progress bar */}
      <div className="budget-progress-section">
        <div className="budget-progress-label">
          <span>Budget Used</span>
          <span className={overBudget ? 'text-danger' : ''}>{pct.toFixed(1)}%</span>
        </div>
        <div className="budget-progress-bar">
          <div
            className={`budget-progress-fill ${overBudget ? 'budget-progress-fill--over' : ''}`}
            style={{ width: `${progressWidth}%` }}
          />
        </div>
      </div>

      {/* Category breakdown */}
      <div className="budget-categories">
        <h4 className="budget-categories__title">Spending by Category</h4>
        <div className="budget-category-grid">
          {BUDGET_CATEGORIES.map((cat) => {
            const amounts = categories[cat];
            const actual = Number(amounts.actualCost);
            const estimated = Number(amounts.estimatedCost);
            const catPct = Number(actualTotal) > 0 ? ((actual / Number(actualTotal)) * 100).toFixed(1) : 0;
            return (
              <div key={cat} className="budget-category-item">
                <div className="budget-category-item__header">
                  <span className="budget-category-item__icon">{CATEGORY_ICONS[cat] || '📦'}</span>
                  <span className="budget-category-item__name">
                    {cat === 'TRANSPORTATION' ? 'Transportation'
                      : cat === 'ACCOMMODATION' ? 'Accommodation'
                        : cat === 'FOOD' ? 'Food'
                          : cat === 'ACTIVITIES' ? 'Activities' : 'Other'}
                  </span>
                  <span className="budget-category-item__amount">
                    Actual {currency.format(actual)}
                    {' · '}Estimate {currency.format(estimated)}
                  </span>
                </div>
                <div className="budget-category-bar">
                  <div
                    className="budget-category-bar__fill"
                    style={{ width: `${catPct}%`, background: CATEGORY_COLORS[cat] || '#64748b' }}
                  />
                </div>
                <span className="budget-category-item__pct">{catPct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
