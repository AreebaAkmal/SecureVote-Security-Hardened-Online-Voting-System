# Class Diagram

```mermaid
classDiagram
    class User {
      +int id
      +string cnic
      +string fullName
      +string motherName
      +string passwordHash
      +string role
    }

    class Election {
      +int id
      +string title
      +string description
      +datetime startsAt
      +datetime endsAt
      +string status
    }

    class Candidate {
      +int id
      +int electionId
      +string name
      +string party
    }

    class Vote {
      +int id
      +int electionId
      +int candidateId
      +string encryptedVote
      +string voteHash
      +datetime submittedAt
    }

    class VoterToken {
      +int id
      +int electionId
      +int userId
      +bool hasVoted
    }

    class AuditLog {
      +int id
      +int userId
      +string action
      +string metadata
      +string previousHash
      +string currentHash
      +datetime createdAt
    }

    User "1" --> "*" Election : creates
    Election "1" --> "*" Candidate : contains
    Election "1" --> "*" Vote : receives
    Candidate "1" --> "*" Vote : selectedIn
    User "1" --> "*" VoterToken : owns
    User "1" --> "*" AuditLog : generates
```
