// src/routes/analytics.js
const express = require('express');
const router = express.Router();
const {
  getTotals,
  getModelUsage,
  getCostComparison,
  getDifficultyDistribution,
  getTotalsInWindow
} = require('../db');

/**
 * GET /api/v1/analytics
 * Query params:
 *   window_days (optional) - integer, default 7
 * Returns a JSON summary of metrics.
 */
router.get('/', async (req, res) => {
  try {
    const windowDays = req.query.window_days ? Number(req.query.window_days) : 7;

    const [totals, modelUsage, costComp, difficultyDist, windowTotals] = await Promise.all([
      getTotals(),
      getModelUsage(),
      getCostComparison(),
      getDifficultyDistribution(),
      getTotalsInWindow(windowDays)
    ]);

    return res.json({
      total_requests: Number(totals.total_requests || 0),
      total_tokens: Number(totals.total_tokens || 0),
      total_cost: Number(totals.total_cost || 0),
      avg_latency_ms: Number(totals.avg_latency_ms || 0),

      model_usage: modelUsage,
      difficulty_distribution: difficultyDist,

      baseline_cost: costComp.baseline_cost,
      actual_cost: costComp.actual_cost,
      cost_saved: costComp.cost_saved,

      window_days: windowDays,
      window_summary: {
        total_requests: Number(windowTotals.total_requests || 0),
        total_tokens: Number(windowTotals.total_tokens || 0),
        total_cost: Number(windowTotals.total_cost || 0)
      }
    });
  } catch (err) {
    console.error('analytics error', err);
    res.status(500).json({ error: 'internal_error', message: err.message });
  }
});

module.exports = router;
