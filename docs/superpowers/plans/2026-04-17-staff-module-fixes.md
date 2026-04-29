# Staff Module Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all security, performance, architecture, and bug issues identified in the staff module review (score 26/50).

**Architecture:** Backend fixes focus on authorization middleware, password hashing, query optimization, and service layer extraction. Frontend fixes focus on eliminating duplicate logic, fixing the history tab bug, reducing N+1 chat polling, and improving type safety.

**Tech Stack:** Express + TypeScript (backend), React + TypeScript (frontend), PostgreSQL, bcrypt

---

## File Structure

**Backend — will modify:**
- `api/_routes/serviceRequestRoutes.ts` — add role-based authorization
- `api/_controllers/authController.ts` — bcrypt password comparison
- `api/_controllers/serviceRequestController.ts` — extract notification logic, fix getAll query
- `api/_models/userModel.ts` — add `getByRoles()`, remove password from default queries
- `api/_routes/chatMessageRoutes.ts` — add batch unread endpoint
- `api/_controllers/chatMessage/index.ts` — export new batch handler
- `api/_controllers/chatMessage/readStatusController.ts` — add batch unread handler
- `api/_models/chatMessageReadModel.ts` — add batch unread method

**Frontend — will modify:**
- `components/staff/services/staffService.ts` — add `includeCompleted` param, add batch unread, rename heartbeat fns
- `components/staff/hooks/useStaffChat.ts` — use batch unread endpoint
- `components/staff/hooks/useStaffRequests.ts` — absorb `useOrderActions` logic
- `components/staff/hooks/useOrderActions.ts` — DELETE (merged into useStaffRequests)
- `components/staff/components/StaffHeader.tsx` — remove service import, use callback prop
- `components/staff/components/OrderDetailModal.tsx` — use handleAction from useStaffRequests
- `components/staff/StaffPortal.tsx` — pass handleAction to modal, handle logout, fix types
- `components/staff/types.ts` — fix `user: any` type
- `components/staff/services/staffUtils.ts` — fix `any` param type
- `components/staff/components/StaffListItem.tsx` — remove unused import
- `services/dataService.ts` — remove console.log leaks in heartbeat/offline fns
- `pages/StaffLoginPage.tsx` — use React Router navigate

---

### Task 1: Add role-based authorization to service-request routes

**Files:**
- Modify: `api/_routes/serviceRequestRoutes.ts:1-16`

- [ ] **Step 1: Add authorization middleware to routes**

```typescript
// api/_routes/serviceRequestRoutes.ts — full file replacement
import { Router } from 'express';
import { serviceRequestController } from '../_controllers/serviceRequestController.js';
import { requireRole, requireStaff } from '../_middleware/authorize.js';

const router = Router();

// GET endpoints — any authenticated staff can view
router.get('/', requireStaff, serviceRequestController.getAll);
router.get('/room/:roomNumber', serviceRequestController.getByRoomNumber); // Guests need this for their own room
router.get('/status/:status', requireStaff, serviceRequestController.getByStatus);
router.get('/type/:type', requireStaff, serviceRequestController.getByType);
router.get('/:id', serviceRequestController.getById); // Guests need to check their own request status

// POST — any authenticated user can create (guests create service requests)
router.post('/', serviceRequestController.create);

// PUT — only staff roles can update status
router.put('/:id', requireRole(['STAFF', 'ADMIN', 'SUPERVISOR', 'RECEPTION']), serviceRequestController.update);

// DELETE — only admin/supervisor can delete
router.delete('/:id', requireRole(['ADMIN', 'SUPERVISOR']), serviceRequestController.delete);

export default router;
```

- [ ] **Step 2: Verify the server starts without errors**

Run: `cd /Users/bcmac/Desktop/projects/buggy_app && npx tsc --noEmit --project api/tsconfig.json 2>&1 | head -20` (or equivalent type check)

Expected: No errors related to serviceRequestRoutes

- [ ] **Step 3: Commit**

```bash
git add api/_routes/serviceRequestRoutes.ts
git commit -m "fix(security): add role-based authorization to service-request routes"
```

---

### Task 2: Remove password from default user queries

**Files:**
- Modify: `api/_models/userModel.ts:27-66`

- [ ] **Step 1: Define a columns constant and update queries**

At the top of userModel (after the User interface, before `export const userModel`), add a constant for safe columns. Then update `getAll`, `getById`, `getByRoomNumber`, `getByRoomNumberAndLastName`, `getByCheckInCode`:

```typescript
// Add after line 24 (after User interface closing brace)
const SAFE_COLUMNS = 'id, last_name, first_name, full_name, room_number, villa_type, role, email, language, notes, current_lat, current_lng, location_updated_at, check_in, check_out, check_in_code, created_at, updated_at';
```

Update each method:

```typescript
// getAll (line 27-30)
async getAll(): Promise<User[]> {
  const result = await pool.query(`SELECT ${SAFE_COLUMNS} FROM users ORDER BY created_at DESC`);
  return result.rows;
},

// getById (line 32-35)
async getById(id: number): Promise<User | null> {
  const result = await pool.query(`SELECT ${SAFE_COLUMNS} FROM users WHERE id = $1`, [id]);
  return result.rows[0] || null;
},

// getByRoomNumber (line 37-40)
async getByRoomNumber(roomNumber: string): Promise<User | null> {
  const result = await pool.query(`SELECT ${SAFE_COLUMNS} FROM users WHERE room_number = $1`, [roomNumber]);
  return result.rows[0] || null;
},

// getByRoomNumberAndLastName (line 42-48)
async getByRoomNumberAndLastName(roomNumber: string, lastName: string): Promise<User | null> {
  const result = await pool.query(
    `SELECT ${SAFE_COLUMNS} FROM users WHERE room_number = $1 AND LOWER(last_name) = LOWER($2)`,
    [roomNumber, lastName]
  );
  return result.rows[0] || null;
},

// getByCheckInCode (line 55-58)
async getByCheckInCode(checkInCode: string): Promise<User | null> {
  const result = await pool.query(`SELECT ${SAFE_COLUMNS} FROM users WHERE check_in_code = $1`, [checkInCode]);
  return result.rows[0] || null;
},
```

- [ ] **Step 2: Add a `getByIdWithPassword` method for auth use**

Add after `getByCheckInCode`:

```typescript
// Used only by auth controller for password verification
async getByIdWithPassword(id: number): Promise<User | null> {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
},

// Used only by auth controller for staff login
async getByRoomNumberWithPassword(roomNumber: string): Promise<User | null> {
  const result = await pool.query('SELECT * FROM users WHERE room_number = $1', [roomNumber]);
  return result.rows[0] || null;
},
```

- [ ] **Step 3: Add `getByRoles` for efficient notification queries**

Add a method to query users by role list (replaces the getAll + filter pattern):

```typescript
async getByRoles(roles: string[]): Promise<User[]> {
  const result = await pool.query(
    `SELECT ${SAFE_COLUMNS} FROM users WHERE role = ANY($1::text[])`,
    [roles]
  );
  return result.rows;
},
```

- [ ] **Step 4: Commit**

```bash
git add api/_models/userModel.ts
git commit -m "fix(security): remove password from default user queries, add role-based lookup"
```

---

### Task 3: Install bcrypt and update staff login

**Files:**
- Modify: `api/_controllers/authController.ts:184-250`
- Modify: `package.json` (install bcrypt)

- [ ] **Step 1: Install bcrypt**

```bash
cd /Users/bcmac/Desktop/projects/buggy_app && npm install bcrypt && npm install -D @types/bcrypt
```

- [ ] **Step 2: Update authController to use bcrypt and new userModel methods**

In `api/_controllers/authController.ts`, add bcrypt import at top:

```typescript
import bcrypt from 'bcrypt';
```

Update `loginStaff` method — change the user lookup and password comparison:

```typescript
// Line ~195: change getByRoomNumber to getByRoomNumberWithPassword
const user = await userModel.getByRoomNumberWithPassword(username);
```

```typescript
// Line ~220: replace plain text comparison with bcrypt
// OLD: if (user.password !== password) {
const isMatch = await bcrypt.compare(password, user.password!);
if (!isMatch) {
  return res.status(401).json({ success: false, message: 'Invalid credentials' });
}
```

- [ ] **Step 3: Create a password migration script**

Create `migrations/intercon/migrate_passwords_bcrypt.ts`:

```typescript
import bcrypt from 'bcrypt';
import { pool } from '../../api/_config/database.js';

const SALT_ROUNDS = 12;

async function migratePasswords() {
  const result = await pool.query(
    "SELECT id, password FROM users WHERE role != 'GUEST' AND password IS NOT NULL"
  );

  console.log(`Found ${result.rows.length} users with passwords to migrate`);

  for (const user of result.rows) {
    // Skip already-hashed passwords (bcrypt hashes start with $2)
    if (user.password.startsWith('$2')) {
      console.log(`User ${user.id}: already hashed, skipping`);
      continue;
    }

    const hashed = await bcrypt.hash(user.password, SALT_ROUNDS);
    await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashed, user.id]);
    console.log(`User ${user.id}: password migrated`);
  }

  console.log('Migration complete');
  await pool.end();
}

migratePasswords().catch(console.error);
```

- [ ] **Step 4: Commit**

```bash
git add api/_controllers/authController.ts package.json package-lock.json migrations/intercon/migrate_passwords_bcrypt.ts
git commit -m "fix(security): use bcrypt for staff password verification"
```

**Note:** After deploying, run: `npx tsx migrations/intercon/migrate_passwords_bcrypt.ts` to hash existing passwords.

---

### Task 4: Fix notification query — replace getAll with getByRoles

**Files:**
- Modify: `api/_controllers/serviceRequestController.ts:107-110`

- [ ] **Step 1: Replace getAll + filter with getByRoles**

In the `create` method, find the EXTEND_STAY notification block (around line 107):

```typescript
// OLD (lines 107-110):
// const allUsers = await userModel.getAll();
// const receptionAndAdmins = allUsers.filter(
//   u => u.role === 'RECEPTION' || u.role === 'ADMIN' || u.role === 'SUPERVISOR'
// );

// NEW:
const receptionAndAdmins = await userModel.getByRoles(['RECEPTION', 'ADMIN', 'SUPERVISOR']);
```

- [ ] **Step 2: Commit**

```bash
git add api/_controllers/serviceRequestController.ts
git commit -m "perf: query users by role instead of loading all users for notifications"
```

---

### Task 5: Fix history tab bug — allow completed requests through staffService

**Files:**
- Modify: `components/staff/services/staffService.ts:5-9`

- [ ] **Step 1: Add includeCompleted parameter to getRequests**

```typescript
// OLD (lines 5-9):
// async getRequests(): Promise<ServiceRequest[]> {
//     const all = await getServiceRequests();
//     return all.filter(r => r.status !== 'COMPLETED');
// },

// NEW:
async getRequests(includeCompleted = false): Promise<ServiceRequest[]> {
    const all = await getServiceRequests();
    return includeCompleted ? all : all.filter(r => r.status !== 'COMPLETED');
},
```

- [ ] **Step 2: Update useStaffRequests to pass includeCompleted**

In `components/staff/hooks/useStaffRequests.ts`, update `loadRequests` to always fetch all (the filtering happens in StaffPortal's useMemo already):

```typescript
// Line 13: change to include completed
const currentRequests = await staffService.getRequests(true);
```

- [ ] **Step 3: Commit**

```bash
git add components/staff/services/staffService.ts components/staff/hooks/useStaffRequests.ts
git commit -m "fix: show completed orders in staff history tab"
```

---

### Task 6: Add batch unread endpoint to reduce N+1 chat polling

**Files:**
- Modify: `api/_models/chatMessageReadModel.ts`
- Modify: `api/_controllers/chatMessage/readStatusController.ts`
- Modify: `api/_controllers/chatMessage/index.ts`
- Modify: `api/_routes/chatMessageRoutes.ts`
- Modify: `services/dataService.ts`
- Modify: `components/staff/services/staffService.ts`
- Modify: `components/staff/hooks/useStaffChat.ts`

- [ ] **Step 1: Add batch unread method to chatMessageReadModel**

In `api/_models/chatMessageReadModel.ts`, add after the existing `getUnreadCount` method:

```typescript
async getBatchUnreadCounts(
  keys: Array<{ roomNumber: string; serviceType: string }>,
  userRole: 'user' | 'staff'
): Promise<Record<string, number>> {
  if (keys.length === 0) return {};

  // Use a single query with UNION ALL for each key
  const conditions = keys.map((_, i) => {
    const rIdx = i * 2 + 1;
    const sIdx = i * 2 + 2;
    return `SELECT $${rIdx}::text as room_number, $${sIdx}::text as service_type`;
  }).join(' UNION ALL ');

  const params: string[] = [];
  keys.forEach(k => { params.push(k.roomNumber, k.serviceType); });

  const result = await pool.query(
    `WITH keys AS (${conditions})
     SELECT k.room_number, k.service_type, COUNT(cm.id)::int as count
     FROM keys k
     LEFT JOIN chat_messages cm ON (
       cm.room_number = k.room_number OR cm.room_number LIKE k.room_number || '+%' OR cm.room_number LIKE '%+' || k.room_number
     ) AND cm.service_type = k.service_type AND cm.role != $${params.length + 1}
     LEFT JOIN chat_message_read_status rs ON rs.room_number = k.room_number AND rs.service_type = k.service_type AND rs.user_role = $${params.length + 1}
     WHERE cm.id IS NULL OR cm.id > COALESCE(rs.last_read_message_id, 0)
     GROUP BY k.room_number, k.service_type`,
    [...params, userRole]
  );

  const counts: Record<string, number> = {};
  for (const row of result.rows) {
    const key = `${row.room_number}_${row.service_type}`;
    counts[key] = row.count;
  }
  return counts;
},
```

- [ ] **Step 2: Add batch unread controller handler**

In `api/_controllers/chatMessage/readStatusController.ts`, add:

```typescript
export async function getBatchUnreadCounts(req: Request, res: Response) {
  try {
    const { keys, user_role } = req.query;

    if (!keys || !user_role) {
      return res.status(400).json({ error: 'keys and user_role are required' });
    }

    // keys format: "101_DINING,102_SPA,103_POOL"
    const parsedKeys = (keys as string).split(',').map(k => {
      const [roomNumber, serviceType] = k.split('_');
      return { roomNumber, serviceType };
    }).filter(k => k.roomNumber && k.serviceType);

    const counts = await chatMessageReadModel.getBatchUnreadCounts(
      parsedKeys,
      user_role as 'user' | 'staff'
    );
    res.json({ counts });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}
```

- [ ] **Step 3: Export and register route**

In `api/_controllers/chatMessage/index.ts`, add to imports and export:

```typescript
import { markAsRead, getUnreadCount, getBatchUnreadCounts } from './readStatusController.js';

// Add to chatMessageController object:
getBatchUnreadCounts,
```

In `api/_routes/chatMessageRoutes.ts`, add before the `/:id` route:

```typescript
router.get('/unread/batch', chatMessageController.getBatchUnreadCounts);
```

- [ ] **Step 4: Add batch unread to frontend dataService**

In `services/dataService.ts`, add after `getServiceUnreadCount`:

```typescript
export const getServiceBatchUnreadCounts = async (
  keys: string,
  userRole: "user" | "staff",
): Promise<Record<string, number>> => {
  try {
    const response = await apiClient.get<{ counts: Record<string, number> }>(
      `/chat-messages/unread/batch?keys=${encodeURIComponent(keys)}&user_role=${userRole}`,
    );
    return response.counts || {};
  } catch (error) {
    logger.error("[getServiceBatchUnreadCounts] Error:", error);
    return {};
  }
};
```

- [ ] **Step 5: Add batch method to staffService**

In `components/staff/services/staffService.ts`, add import and method:

```typescript
// Update import line to include getServiceBatchUnreadCounts
import { getServiceRequests, updateServiceStatus, getServiceUnreadCount, getServiceBatchUnreadCounts, updateDriverHeartbeat, markDriverOffline } from '../../../services/dataService';

// Add method to staffService object:
async getBatchUnreadCounts(keys: string): Promise<Record<string, number>> {
    return getServiceBatchUnreadCounts(keys, 'staff');
},
```

- [ ] **Step 6: Update useStaffChat to use batch endpoint**

Replace the N+1 loop in `components/staff/hooks/useStaffChat.ts`:

```typescript
// Replace the entire checkUnread function (lines 10-38):
const checkUnread = async () => {
    if (requests.length === 0) {
        setUnreadCounts({});
        return;
    }

    const keys = requests.map(r => `${r.roomNumber}_${r.type}`).join(',');
    const newUnreadCounts = await staffService.getBatchUnreadCounts(keys);

    const prev = prevUnreadRef.current;
    const newlyUnread: string[] = [];
    Object.entries(newUnreadCounts).forEach(([key, count]) => {
        if (count > (prev[key] || 0)) newlyUnread.push(key);
    });

    if (newlyUnread.length > 0) {
        setFlashingChats(prev => {
            const next = new Set(prev);
            newlyUnread.forEach(k => next.add(k));
            return next;
        });
        setTimeout(() => {
            setFlashingChats(prev => {
                const next = new Set(prev);
                newlyUnread.forEach(k => next.delete(k));
                return next;
            });
        }, 4000);
    }
    prevUnreadRef.current = newUnreadCounts;
    setUnreadCounts(newUnreadCounts);
};
```

- [ ] **Step 7: Commit**

```bash
git add api/_models/chatMessageReadModel.ts api/_controllers/chatMessage/readStatusController.ts api/_controllers/chatMessage/index.ts api/_routes/chatMessageRoutes.ts services/dataService.ts components/staff/services/staffService.ts components/staff/hooks/useStaffChat.ts
git commit -m "perf: batch unread chat counts into single API call"
```

---

### Task 7: Merge useOrderActions into useStaffRequests and fix StaffHeader

**Files:**
- Modify: `components/staff/hooks/useStaffRequests.ts`
- Delete: `components/staff/hooks/useOrderActions.ts`
- Modify: `components/staff/components/OrderDetailModal.tsx`
- Modify: `components/staff/components/StaffHeader.tsx`
- Modify: `components/staff/StaffPortal.tsx`

- [ ] **Step 1: Add isActionLoading to useStaffRequests**

In `components/staff/hooks/useStaffRequests.ts`, add loading state and update handleAction:

```typescript
// Add to imports:
// (no new imports needed)

// Add state inside the hook (after line 9):
const [isActionLoading, setIsActionLoading] = useState(false);

// Replace handleAction (lines 38-46):
const handleAction = async (id: string, newStatus: 'CONFIRMED' | 'COMPLETED') => {
    setIsActionLoading(true);
    try {
        await staffService.updateStatus(id, newStatus);
        showToast(`Order ${newStatus === 'CONFIRMED' ? 'confirmed' : 'completed'}!`, 'success');
        await loadRequests();
    } catch (error: any) {
        console.error('Failed to update status:', error);
        showToast(error.message || `Failed to ${newStatus.toLowerCase()} order`, 'error');
    } finally {
        setIsActionLoading(false);
    }
};

// Update return (line 48):
return { requests, handleAction, isActionLoading, refreshRequests: loadRequests };
```

- [ ] **Step 2: Update StaffPortal to handle logout and pass handleAction to modal**

In `components/staff/StaffPortal.tsx`:

Add staffService import and create handleLogout:

```typescript
// Add import:
import { staffService } from './services/staffService';
import { UserRole } from '../../types';

// Inside StaffPortal component, add handleLogout (after hooks):
const handleLogout = async () => {
    if (user.id && (user.role === UserRole.STAFF || user.role === UserRole.SUPERVISOR)) {
        try { await staffService.setOffline(user.id); } catch (e) { console.error(e); }
    }
    onLogout();
};
```

Update StaffHeader to use handleLogout:

```typescript
// Change:
<StaffHeader user={user} onLogout={onLogout} ...
// To:
<StaffHeader user={user} onLogout={handleLogout} ...
```

Update OrderDetailModal to receive handleAction and isActionLoading instead of onRefresh+showToast:

```typescript
{selectedOrder && (
    <OrderDetailModal
        req={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onAction={handleAction}
        isActionLoading={isActionLoading}
    />
)}
```

- [ ] **Step 3: Update StaffHeader — remove service import**

In `components/staff/components/StaffHeader.tsx`:

```typescript
// Remove line 4: import { staffService } from '../services/staffService';

// Replace handleLogout (lines 17-21):
const handleLogout = () => {
    onLogout(); // Logout logic (including setOffline) is now in StaffPortal
};

// Or just use onLogout directly in the button:
<button onClick={onLogout} className="...">Logout</button>
```

- [ ] **Step 4: Update OrderDetailModal to use onAction prop**

In `components/staff/components/OrderDetailModal.tsx`, update the props interface and replace the internal useOrderActions usage:

Replace:
```typescript
interface OrderDetailModalProps {
  req: ServiceRequest;
  onClose: () => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}
```

With:
```typescript
interface OrderDetailModalProps {
  req: ServiceRequest;
  onClose: () => void;
  onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
  isActionLoading: boolean;
}
```

Remove `useOrderActions` import and usage. Use `onAction` and `isActionLoading` from props instead. After a successful action call `onClose()`.

- [ ] **Step 5: Delete useOrderActions.ts**

```bash
rm components/staff/hooks/useOrderActions.ts
```

Verify no other files import it:

```bash
grep -r "useOrderActions" components/ services/ pages/ --include="*.ts" --include="*.tsx"
```

Expected: No results (only the deleted file).

- [ ] **Step 6: Commit**

```bash
git add components/staff/hooks/useStaffRequests.ts components/staff/StaffPortal.tsx components/staff/components/StaffHeader.tsx components/staff/components/OrderDetailModal.tsx
git rm components/staff/hooks/useOrderActions.ts
git commit -m "refactor: merge useOrderActions into useStaffRequests, move logout logic to StaffPortal"
```

---

### Task 8: Fix types and cleanup

**Files:**
- Modify: `components/staff/types.ts:10-11`
- Modify: `components/staff/services/staffUtils.ts:37`
- Modify: `components/staff/components/StaffListItem.tsx:3`
- Modify: `services/dataService.ts:979-997`
- Modify: `pages/StaffLoginPage.tsx:8-11`

- [ ] **Step 1: Fix `user: any` in StaffPortalProps**

In `components/staff/types.ts`:

```typescript
// OLD (line 10-11):
// export interface StaffPortalProps {
//     onLogout: () => void;
//     user: any;
// }

// NEW:
import { User } from '../../types';

export interface StaffPortalProps {
    onLogout: () => void;
    user: User;
}
```

Note: `User` is already imported from `../../types` on line 1. Update the import to include it:

```typescript
import { ServiceRequest, UserRole, User } from '../../types';
```

- [ ] **Step 2: Fix parseOrderDetails `any` type**

In `components/staff/services/staffUtils.ts`:

```typescript
// OLD (line 37):
// export const parseOrderDetails = (req: any) => {

// NEW:
import { ServiceRequest } from '../../../types';

export const parseOrderDetails = (req: ServiceRequest) => {
    let orderItems: Array<{ name: string }> = [];
    let orderNote = '';
    if (req.items && req.items.length > 0) {
        orderItems = req.items.map((item: any) => ({
            ...item,
            name: getLocalizedValue(item, 'name', 'en')
        }));
    // ... rest unchanged
```

- [ ] **Step 3: Remove unused import in StaffListItem**

In `components/staff/components/StaffListItem.tsx`:

```typescript
// OLD (line 3):
// import { Clock, MessageSquare, CheckCircle, ChevronRight } from 'lucide-react';

// NEW — remove CheckCircle (unused):
import { Clock, MessageSquare, ChevronRight } from 'lucide-react';
```

- [ ] **Step 4: Remove console.log leaks in dataService heartbeat functions**

In `services/dataService.ts`:

```typescript
// updateDriverHeartbeat (lines 977-989) — remove console.log:
export const updateDriverHeartbeat = async (userId: string): Promise<void> => {
  try {
    await apiClient.put(`/users/${userId}`, {});
  } catch (error) {
    // Silently fail - heartbeat is not critical
  }
};

// markDriverOffline (lines 992-1002) — remove console.log:
export const markDriverOffline = async (userId: string): Promise<void> => {
  try {
    await apiClient.post(`/users/${userId}/offline`, {});
  } catch (error) {
    logger.error("[Logout] Failed to mark driver offline", { error, userId });
  }
};
```

- [ ] **Step 5: Use React Router navigate in StaffLoginPage**

In `pages/StaffLoginPage.tsx`:

```typescript
// Add import:
import { useNavigate } from 'react-router-dom';

// Inside component:
const navigate = useNavigate();

// Replace window.location.href (line 11):
// OLD: window.location.href = '/staff';
// NEW:
navigate('/staff');
```

- [ ] **Step 6: Fix `depts: any` type in StaffPortal**

In `components/staff/StaffPortal.tsx`:

```typescript
// OLD (line 29):
// const depts: any = { ALL: 0, DINING: 0, SPA: 0, POOL: 0, BUTLER: 0, HOUSEKEEPING: 0 };

// NEW:
const depts: Record<string, number> = { ALL: 0, DINING: 0, SPA: 0, POOL: 0, BUTLER: 0, HOUSEKEEPING: 0 };
```

- [ ] **Step 7: Commit**

```bash
git add components/staff/types.ts components/staff/services/staffUtils.ts components/staff/components/StaffListItem.tsx services/dataService.ts pages/StaffLoginPage.tsx components/staff/StaffPortal.tsx
git commit -m "fix: resolve any types, remove console.log leaks, use React Router navigate"
```

---

### Task 9: Verify build and final check

- [ ] **Step 1: Run TypeScript type check**

```bash
cd /Users/bcmac/Desktop/projects/buggy_app && npx tsc --noEmit
```

Expected: No errors

- [ ] **Step 2: Run build**

```bash
npm run build
```

Expected: Build succeeds

- [ ] **Step 3: Run tests**

```bash
npm run test:run
```

Expected: All tests pass

- [ ] **Step 4: Final commit if any fixes needed**

Fix any build/test issues discovered, then commit.
