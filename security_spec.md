# Security Specification — Workload Audit Leads & Launch HQ

## 1. Data Invariants
1. **Anonymous Public Lead Creation**: Unauthenticated visitors on `/` may `create` validated documents under `/leads/{leadId}` (`email`, server `timestamp == request.time`, allowlisted `source`, optional allowlisted `tier`).
2. **Owner-Only Lead Reads**: ONLY the verified Firebase Auth user whose UID matches `/settings/launch_hq.ownerUid` may `get` or `list` `/leads/{leadId}`. Anonymous users and any other signed-in Google account are denied. Nobody may `update` or `delete` leads from the client.
3. **First-Account Owner Claim (`/settings/launch_hq`)**:
   - The first verified Google user to sign in may `create` `/settings/launch_hq` with `ownerUid == request.auth.uid`.
   - Once created, `ownerUid`, `ownerEmail`, and `claimedAt` are immutable.
   - Only that `ownerUid` may `get` or `update` `/settings/launch_hq` (and `update` may ONLY touch `liveUrl`, `visitors`, `checklist`, and `updatedAt`).
   - All other accounts are denied both read and write. `list` and `delete` are permanently denied.
4. **Strict Schema & No Ghost Fields**: Both `/leads/{leadId}` and `/settings/launch_hq` enforce `hasAll` + `hasOnly` key checks, string length bounds, and server timestamps (`== request.time`).
5. **Default Deny**: All other collections and paths default to `allow read, write: if false;`.

## 2. Adversarial Payloads Covered
1. Lead shadow field injection (`isAdmin: true`) -> DENIED
2. Lead malformed email / oversized email (>254 chars) -> DENIED
3. Lead forged client timestamp -> DENIED
4. Lead invalid `source` or `tier` -> DENIED
5. Anonymous or non-owner `get` / `list` on `/leads` -> DENIED
6. Any `update` or `delete` on `/leads` -> DENIED
7. Non-owner attempting to read `/settings/launch_hq` -> DENIED
8. Non-owner attempting to overwrite/update `/settings/launch_hq` -> DENIED
9. Owner attempting to mutate immutable `ownerUid` or `claimedAt` -> DENIED
10. Settings shadow field injection or invalid checklist keys -> DENIED
11. Unverified email account attempting claim or read -> DENIED
12. Write to arbitrary `/settings/other_doc` or unmapped collection -> DENIED
