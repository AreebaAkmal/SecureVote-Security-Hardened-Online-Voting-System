# Use Case Diagram

```mermaid
flowchart LR
    voter([Voter]) --> UC1((Register Account))
    voter --> UC2((Login with CNIC + Identity + Password))
    voter --> UC3((Verify OTP 2FA))
    voter --> UC4((Cast Encrypted Vote))
    voter --> UC5((View Election Status))

    admin([Admin]) --> UA1((Create Election))
    admin --> UA2((Manage Candidates))
    admin --> UA3((Open/Close Election))
    admin --> UA4((View Results After End))
    admin --> UA5((Monitor Audit Logs))

    UC4 --> SEC1((One Vote Per Voter))
    UC4 --> SEC2((Anonymous Ballot Storage))
    UC4 --> SEC3((End-to-End Encryption))
    UA5 --> SEC4((Tamper-Evident Audit Chain))
```
