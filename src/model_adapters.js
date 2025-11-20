// src/model_adapters.js
require('dotenv').config();
const axios = require('axios');

/**
 * Exports dispatchToModel(difficulty, prompt, metadata)
 * returns { model_name, response_text, tokens_used, cost_usd }
 *
 * Uses endpoints from .env:
 * CHEAP_MODEL_ENDPOINT, MIDDLE_MODEL_ENDPOINT, EXPENSIVE_MODEL_ENDPOINT
 *
 * Cost per 1k tokens configured via COST_*_PER_1K in .env
 */

// read endpoints from env
const CHEAP_EP = process.env.CHEAP_MODEL_ENDPOINT;
const MID_EP = process.env.MIDDLE_MODEL_ENDPOINT;
const EXP_EP = process.env.EXPENSIVE_MODEL_ENDPOINT;

const COST_CHEAP_PER_1K = parseFloat(process.env.COST_CHEAP_PER_1K || '0.001');
const COST_MID_PER_1K = parseFloat(process.env.COST_MID_PER_1K || '0.01');
const COST_EXP_PER_1K = parseFloat(process.env.COST_EXP_PER_1K || '0.12');

/** crude token estimator: words * 0.75 (tune later or replace with tokenizer lib) */
function estimateTokens(text) {
  if (!text) return 0;
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words * 0.75));
}

function costForModel(modelName, tokens) {
  const per1k = modelName === 'cheap' ? COST_CHEAP_PER_1K
    : modelName === 'mid' ? COST_MID_PER_1K
    : COST_EXP_PER_1K;
  return (tokens / 1000.0) * per1k;
}

async function callEndpoint(endpoint, payload) {
  // basic POST; expecting JSON { text, tokens_used? } in the response
  // Timeout is small so local mock server is fast
  const resp = await axios.post(endpoint, payload, { timeout: 15000 });
  // consolidate fields
  const data = resp.data || {};
  const text = data.text || data.response || data.result || '';
  const tokens_from_server = Number(data.tokens_used || 0) || 0;
  return { text, tokens_from_server };
}

async function dispatchToModel(difficulty, prompt, metadata = {}) {
  let endpoint, modelName;
  if (difficulty === 'simple') {
    endpoint = CHEAP_EP;
    modelName = 'cheap';
  } else if (difficulty === 'medium') {
    endpoint = MID_EP;
    modelName = 'mid';
  } else {
    endpoint = EXP_EP;
    modelName = 'expensive';
  }

  if (!endpoint) {
    throw new Error(`No endpoint configured for model "${modelName}". Check .env.`);
  }

  // Call the model endpoint. We send prompt and metadata for future expansion.
  const payload = { prompt, metadata };
  const { text, tokens_from_server } = await callEndpoint(endpoint, payload);

  // tokens used: prefer server-provided otherwise estimate from prompt+text
  const tokens_used = tokens_from_server > 0 ? tokens_from_server : estimateTokens(prompt + ' ' + text);
  const cost = costForModel(modelName, tokens_used);

  return {
    model_name: modelName,
    response_text: text,
    tokens_used,
    cost_usd: Number(cost.toFixed(6))
  };
}

module.exports = { dispatchToModel, estimateTokens, costForModel };
