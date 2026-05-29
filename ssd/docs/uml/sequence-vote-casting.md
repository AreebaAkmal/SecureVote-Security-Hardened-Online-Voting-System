# Sequence Diagram - Secure Vote Casting

```mermaid
sequenceDiagram
    actor V as Voter
    participant UI as Web UI
    participant API as Express API
    participant DB as SQLite DB
    participant CR as Crypto Service
    participant AL as Audit Service

    V->>UI: Select election and candidate
    UI->>API: POST /vote/:electionId
    API->>DB: Check election status/time window
    API->>DB: Check voter_tokens(has_voted)
    DB-->>API: Eligible
    API->>CR: encryptVote(payload)
    CR-->>API: encryptedVote + hash
    API->>DB: Insert vote(encrypted_vote, vote_hash)
    API->>DB: Upsert voter_tokens has_voted=1
    API->>AL: logAction(VOTE_CAST)
    AL->>DB: Insert hash-chained audit log
    API-->>UI: Redirect /dashboard (success)
```
