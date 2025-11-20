// src/routes/route.js
const express = require('express');
const router = express.Router();
const { classifyPrompt } = require('../router_agent');
const { dispatchToModel } = require('../model_adapters');

/**
 * POST /api/v1/route
 * Body: { prompt: string, user_id?: string, metadata?: object }
 * Response:
 * {
 *   model_used,
 *   difficulty,
 *   reason,
 *   response,
 *   tokens_used,
 *   cost,
 *   latency_ms
 * }
 */
router.post('/route', async (req, res) => {
  const start = Date.now();
  try {
    const { prompt, user_id, metadata } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'prompt (string) is required' });
    }

    // 1) classify
    const { difficulty, reason } = await classifyPrompt(prompt, metadata);

    // 2) dispatch to appropriate model
    const { model_name, response_text, tokens_used, cost_usd } = await dispatchToModel(difficulty, prompt, metadata);

    const latency_ms = Date.now() - start;

    // Return structured response (we'll add DB logging later)
    const { logRequest } = require('../db');
await logRequest({
    user_id,
    prompt,
    model_used: model_name,
    difficulty,
    reason,
    tokens_used,
    cost_usd,
    latency_ms,
    metadata
});


    return res.json({
      model_used: model_name,
      difficulty,
      reason,
      response: response_text,
      tokens_used,
      cost: cost_usd,
      latency_ms
    });
  } catch (err) {
    console.error('route error', err);
    return res.status(500).json({ error: 'internal_error', message: err.message });
  }
});

module.exports = router;
