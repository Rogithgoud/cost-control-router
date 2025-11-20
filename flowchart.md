# FLOW CHART

1. User sends POST /api/v1/route
2. Router Agent analyzes the prompt
3. Difficulty assigned:
   - simple
   - medium
   - hard
4. Dispatcher selects model:
   - simple → cheap model
   - medium → mid model
   - hard → expensive model
5. Model responds
6. Cost + token + latency calculated
7. Log inserted into PostgreSQL
8. Analytics API aggregates:
   - cost saved
   - model usage
   - difficulty distribution
