# Security Specification for FlexiVocab

## Data Invariants
- A User can only access sets they created (`userId` matches `request.auth.uid`).
- A Term can only be accessed/modified if the parent Set belongs to the user.

## The "Dirty Dozen" Payloads (Examples)
1. Creating a set with a different `userId` than the authenticated user.
2. Updating a set's `userId`.
3. Reading another user's set.
4. Writing to a term without auth.
5. Writing to a term not belonging to an owned set.
6. Injecting a large string into term/definition.
7. Attempting to add a 'ghost field' to a set.
8. Updating a critical field (`setId`, `userId`) of a term.
9. Attempting deletion of a term without having access to the set.
10. Attempting to update `createdAt` field after creation.
11. Injecting a massive ID for `setId` or `termId`.
12. Attempting to read/write as anonymous (if applicable - assuming verified users).

## Test Runner (firestore.rules.test.ts)
(To be implemented in test environment context)
