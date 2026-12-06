# Security Specification: Krono Studio

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`interests`, `tasks`, `notes`, `chatMessages`) is strictly private to the authenticated owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`).
2. `ownerId` in every subcollection document and profile document must match `userId` and `request.auth.uid`, and is immutable after creation.
3. All document IDs (`userId`, `interestId`, `taskId`, `noteId`, `messageId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
4. All strings enforce strict `.size()` bounds matching `firebase-blueprint.json`.
5. `createdAt` and `updatedAt` timestamps must equal `request.time`; `createdAt` is immutable on update.
6. No extra shadow fields (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`
2. Unverified email (`email_verified: false`) write on `/users/u1/tasks/t1`
3. Cross-user read (`uid: u2` reading `/users/u1`)
4. Cross-user write (`uid: u2` creating `/users/u1/interests/i1` with `ownerId: 'u2'`)
5. Identity spoofing (`uid: u1` creating `/users/u1/tasks/t1` with `ownerId: 'u2'`)
6. Shadow field injection (`isAdmin: true` added to `/users/u1`)
7. Client-forged timestamp (`createdAt: new Date(0)` instead of `serverTimestamp()`)
8. Immutable `ownerId` mutation on update (`/users/u1/tasks/t1` changing `ownerId`)
9. Immutable `createdAt` mutation on update (`/users/u1/tasks/t1` changing `createdAt`)
10. Invalid enum value (`priority: 'critical_override'` on `/users/u1/tasks/t1`)
11. Resource poisoning (10,000-char string in `title` or invalid ID `../admin`)
12. `list` scraping across `/users` collection without owner scope
