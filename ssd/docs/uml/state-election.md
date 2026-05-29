# State Diagram - Election Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Scheduled
    Scheduled --> Active: Admin sets active
    Active --> Closed: End time reached or admin closes
    Closed --> [*]
```
