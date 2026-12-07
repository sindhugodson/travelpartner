import { Chart as ChartJS } from 'chart.js';
import './AnalyticsDashboard';
import { describe, expect, it } from 'vitest';

describe('AnalyticsDashboard chart registration', () => {
  it('registers the filler plugin required by the monthly spending trend', () => {
    expect(ChartJS.registry.plugins.get('filler')).toBeDefined();
  });
});
