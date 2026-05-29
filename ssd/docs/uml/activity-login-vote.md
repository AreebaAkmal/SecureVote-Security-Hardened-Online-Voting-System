# Activity Diagram - Login and Vote

```mermaid
flowchart TD
    A[Start] --> B[Enter CNIC, Full Name, Mother Name, Password]
    B --> C{Identity Match?}
    C -- No --> X[Reject Login]
    C -- Yes --> D{Password Valid?}
    D -- No --> X
    D -- Yes --> E[Generate OTP]
    E --> F[User enters OTP]
    F --> G{OTP Valid and Not Expired?}
    G -- No --> X
    G -- Yes --> H[Open Dashboard]
    H --> I[Select Election]
    I --> J{Election Active + Within Time?}
    J -- No --> Y[Block Voting]
    J -- Yes --> K{Already Voted?}
    K -- Yes --> Y
    K -- No --> L[Encrypt Ballot]
    L --> M[Store Vote + Mark Token]
    M --> N[Write Audit Log]
    N --> O[Success Message]
```
