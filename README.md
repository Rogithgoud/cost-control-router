# LLM Cost-Control Smart Router

A complete AI infrastructure mini-project that intelligently routes prompts based on difficulty levels to minimize cost and maximize performance.

## Features

- Rule-based Router Agent (simple / medium / hard)
- Dynamic Model Dispatch (cheap / mid / expensive)
- Mock Model Server for testing
- Token + Cost + Latency engine
- PostgreSQL request logging
- Analytics API with:
  - Cost saved
  - Total usage
  - Difficulty distribution
  - Model usage
- Fully modular architecture

---

##  System Architecture
Client Request (/route)
↓
Router Agent (Classifier)
↓
┌───────────────┬───────────────┬────────────────┐
│ simple │ medium │ hard │
↓ ↓ ↓
Cheap Model Mid Model Expensive Model
↓
Cost + Token Engine
↓
PostgreSQL Logging
↓
Analytics API (/analytics)

