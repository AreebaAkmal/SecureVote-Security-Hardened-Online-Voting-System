# Deployment Diagram

```mermaid
flowchart LR
    U[Voter/Admin Browser] --> W[Node.js Express Web Server]
    W --> C[Crypto Service AES-256-GCM]
    W --> D[(SQLite Database)]
    W --> A[Audit Log Hash Chain]
    W --> O[OTP Module]
```
