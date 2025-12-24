# PayPlat – Scalable Payment & Authentication Backend

PayPlat is a learning-focused but production-grade backend system that demonstrates how modern authentication, payments, and horizontal scaling work together in a real-world architecture.

The project emphasizes **correct system design**, **security**, and **scalability**, rather than just basic CRUD functionality.

---

## Features

### Authentication & Security
- JWT-based authentication with short-lived access tokens
- Refresh token rotation with database-backed revocation
- Secure logout with refresh token invalidation
- CSRF protection for state-changing operations
- Google OAuth integration
- HttpOnly cookie-based token storage

### Payments & Transactions
- Deposit and transfer money between accounts
- Atomic balance updates using database transactions
- Idempotent transaction handling using reference IDs
- Protection against double-spend and replay attacks
- Transaction history with credit/debit classification

### Rate Limiting
- Per-route rate limiting using `express-rate-limit`
- Stricter limits for sensitive endpoints such as login and transfers
- Separate limits for read-heavy and write-heavy APIs
- Designed to work correctly behind a load balancer

### Horizontal Scalability
- Multiple Express backend instances running on different ports
- Nginx used as a reverse proxy and load balancer
- Stateless backend design enabling safe horizontal scaling
- Load balancing verified using process IDs and Nginx access logs

### Infrastructure & Architecture
- Nginx reverse proxy with upstream load balancing
- Clear separation between frontend, backend, and infrastructure
- Database used as the single source of truth
- No in-memory session storage

---

## Tech Stack

### Backend
- Node.js
- Express.js
- PostgreSQL
- Nginx

### Security
- JWT
- CSRF tokens
- HttpOnly cookies
- Rate limiting

### Tooling
- VS Code
- Git
- PM2 (optional, for cluster mode)