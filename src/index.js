// src/index.js
require('dotenv').config();
const express = require('express');
const bodyParser = express.json;
const routeRouter = require('./routes/route');

const app = express();
app.use(bodyParser({ limit: '1mb' }));

// Mount API router under /api/v1
app.use('/api/v1', routeRouter);

// simple health
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// near top where other routers are imported
const analyticsRouter = require('./routes/analytics');

// ...after mounting API router:
app.use('/api/v1', routeRouter);
app.use('/api/v1/analytics', analyticsRouter);   // mount analytics


const HOST = process.env.APP_HOST || '0.0.0.0';
const PORT = process.env.APP_PORT || 8000;
app.listen(PORT, HOST, () => {
  console.log(`Server listening at http://${HOST}:${PORT}`);
});
