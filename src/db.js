// src/db.js
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// existing logRequest(...) should already be in this file
async function logRequest({
    user_id,
    prompt,
    model_used,
    difficulty,
    reason,
    tokens_used,
    cost_usd,
    latency_ms,
    metadata = {}
}) {
    const query = `
        INSERT INTO request_logs 
            (user_id, prompt, model_used, difficulty, reason, tokens_used, cost_usd, latency_ms, metadata)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9);
    `;
    const values = [
        user_id || null,
        prompt || "",
        model_used,
        difficulty,
        reason,
        tokens_used,
        cost_usd,
        latency_ms,
        metadata
    ];
    try {
        await pool.query(query, values);
    } catch (err) {
        console.error("DB log error:", err.message);
    }
}

/**
 * Analytics helpers
 */

// Basic totals summary
async function getTotals() {
    const sql = `
      SELECT
        COUNT(*)::int AS total_requests,
        COALESCE(SUM(tokens_used)::bigint,0) AS total_tokens,
        COALESCE(SUM(cost_usd)::numeric,0) AS total_cost,
        COALESCE(AVG(latency_ms)::numeric,0) AS avg_latency_ms
      FROM request_logs;
    `;
    const r = await pool.query(sql);
    return r.rows[0];
}

// Model usage (counts per model)
async function getModelUsage() {
    const sql = `
      SELECT model_used, COUNT(*)::int as count
      FROM request_logs
      GROUP BY model_used
      ORDER BY count DESC;
    `;
    const r = await pool.query(sql);
    // return as object map for convenience
    const map = {};
    r.rows.forEach(row => { map[row.model_used || 'unknown'] = row.count; });
    return map;
}

// Cost baseline vs actual cost (baseline: all requests processed by expensive model)
async function getCostComparison() {
    // read expensive per-1k token price from env (fallback default if missing)
    const expensivePer1k = parseFloat(process.env.COST_EXP_PER_1K || process.env.COST_EXP_PER_1K || '0.12');

    // total tokens and actual cost come from aggregates
    const sql = `
      SELECT COALESCE(SUM(tokens_used)::bigint, 0) AS total_tokens,
             COALESCE(SUM(cost_usd)::numeric, 0) AS actual_cost
      FROM request_logs;
    `;
    const r = await pool.query(sql);
    const total_tokens = Number(r.rows[0].total_tokens || 0);
    const actual_cost = Number(r.rows[0].actual_cost || 0);

    const baseline_cost = (total_tokens / 1000.0) * expensivePer1k;
    const cost_saved = baseline_cost - actual_cost;

    return {
        total_tokens,
        actual_cost: Number(actual_cost.toFixed(6)),
        baseline_cost: Number(baseline_cost.toFixed(6)),
        cost_saved: Number(cost_saved.toFixed(6))
    };
}

// Requests by difficulty
async function getDifficultyDistribution() {
    const sql = `
      SELECT difficulty, COUNT(*)::int as count
      FROM request_logs
      GROUP BY difficulty;
    `;
    const r = await pool.query(sql);
    const map = {};
    r.rows.forEach(row => { map[row.difficulty || 'unknown'] = row.count; });
    return map;
}

// Simple time-windowed totals (last N days)
async function getTotalsInWindow(days = 7) {
    const sql = `
      SELECT
        COUNT(*)::int AS total_requests,
        COALESCE(SUM(tokens_used)::bigint,0) AS total_tokens,
        COALESCE(SUM(cost_usd)::numeric,0) AS total_cost
      FROM request_logs
      WHERE timestamp >= now() - ($1 || ' days')::interval;
    `;
    const r = await pool.query(sql, [String(days)]);
    return r.rows[0];
}

module.exports = {
    logRequest,
    getTotals,
    getModelUsage,
    getCostComparison,
    getDifficultyDistribution,
    getTotalsInWindow
};
