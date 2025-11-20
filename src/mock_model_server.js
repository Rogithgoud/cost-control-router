// src/mock_model_server.js
/**
 * Very small mock model server.
 * - Listens on port 9000 (default)
 * - Endpoints: /cheap, /mid, /expensive
 * - Responds with { text: "...", tokens_used: N }
 *
 * Run separately with: node src/mock_model_server.js
 */

const express = require('express');
const bodyParser = express.json;
const app = express();
app.use(bodyParser({ limit: '1mb' }));

function fakeResponseFor(prompt, modelTag) {
  // create a reply that depends on modelTag so you can see differences
  const base = `(${modelTag}) mock reply for: ${String(prompt).slice(0, 200)}`;
  // tokens_used: crude function: length of base words * factor depending on model
  const words = base.trim().split(/\s+/).length;
  const factor = modelTag === 'cheap' ? 0.9 : modelTag === 'mid' ? 1.1 : 1.4;
  const tokens_used = Math.max(1, Math.round(words * factor * 0.8));
  return { text: base, tokens_used };
}

app.post('/cheap', (req, res) => {
  const prompt = req.body?.prompt || '';
  return res.json(fakeResponseFor(prompt, 'cheap'));
});

app.post('/mid', (req, res) => {
  const prompt = req.body?.prompt || '';
  return res.json(fakeResponseFor(prompt, 'mid'));
});

app.post('/expensive', (req, res) => {
  const prompt = req.body?.prompt || '';
  return res.json(fakeResponseFor(prompt, 'expensive'));
});

const PORT = process.env.MOCK_MODEL_PORT || 9000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mock model server listening on http://0.0.0.0:${PORT}`);
});
