# Staff Module UI Redesign — Cam & Trắng Adapted Luxury

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the staff login page and entire staff portal module with a premium orange/white aesthetic — Playfair Display + Barlow typography, glassmorphism login card, orange gradient accents.

**Architecture:** Create a dedicated `StaffLoginPremium.tsx` component (not touching shared `StaffLogin.tsx`). Update all existing staff portal components' Tailwind classes to switch from indigo/purple to orange/white. Add Barlow font to Google Fonts import.

**Tech Stack:** React 19, TypeScript, Tailwind CSS (CDN), Playfair Display + Barlow fonts, lucide-react icons

**Spec:** `docs/superpowers/specs/2026-04-24-staff-ui-redesign-design.md`

---

## File Structure

| File | Action | Purpose |
|------|--------|---------|
| `index.html:34-36` | MODIFY | Add Barlow font to Google Fonts import |
| `components/login/StaffLoginPremium.tsx` | CREATE | Dedicated premium login for staff role |
| `pages/StaffLoginPage.tsx` | MODIFY | Switch import to StaffLoginPremium |
| `components/staff/components/StaffHeader.tsx` | MODIFY | Orange gradient header |
| `components/staff/components/StaffFilters.tsx` | MODIFY | Pill-style toggle + orange filter pills |
| `components/staff/components/StaffRequestCard.tsx` | MODIFY | Playfair room number + orange confirm button |
| `components/staff/components/BottomTabBar.tsx` | MODIFY | Active tab → orange |
| `components/staff/components/StaffListItem.tsx` | MODIFY | Selected state → orange |
| `components/staff/components/MasterDetailLayout.tsx` | MODIFY | Border/bg colors |
| `components/staff/components/MobileDetailView.tsx` | MODIFY | Orange header bar |
| `components/staff/components/OrderDetail.tsx` | MODIFY | Orange confirm button |
| `components/staff/components/EmptyDetailState.tsx` | MODIFY | Minor color tweaks |
| `components/staff/components/StaffToast.tsx` | NO CHANGE | Already neutral colors |
| `components/staff/StaffPortal.tsx` | MODIFY | Background → `bg-[#fafafa]` |
| `components/staff/services/staffUtils.ts` | MODIFY | Update `getTypeStyle` badge colors |

---

### Task 1: Add Barlow Font

**Files:**
- Modify: `index.html:34-36`

- [ ] **Step 1: Update Google Fonts import to include Barlow**

In `index.html`, replace the font link (lines 34-36):

```html
<link
    href="https://fonts.googleapis.com/css2?family=Barlow:wght@300;400;500;600;700;800&family=Playfair+Display:wght@400;700;900&family=Lato:wght@400;700&display=swap"
    rel="stylesheet">
```

Changes: Added `Barlow:wght@300;400;500;600;700;800` and `900` weight for Playfair Display. Kept Lato for other modules.

- [ ] **Step 2: Verify font loads**

Run: `npm run dev`
Open browser → DevTools → Network tab → filter "fonts.googleapis" → verify Barlow is loaded.

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat(staff): add Barlow font to Google Fonts import"
```

---

### Task 2: Create StaffLoginPremium Component

**Files:**
- Create: `components/login/StaffLoginPremium.tsx`
- Modify: `pages/StaffLoginPage.tsx`

- [ ] **Step 1: Create StaffLoginPremium.tsx**

Create `components/login/StaffLoginPremium.tsx` with the following content:

```tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../../types';
import { authenticateStaff } from '../../services/authService';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

interface StaffLoginPremiumProps {
  onLoginSuccess: (user: any) => void;
  setLanguage: (lang: string) => void;
}

export const StaffLoginPremium: React.FC<StaffLoginPremiumProps> = ({ onLoginSuccess, setLanguage }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError('');

    try {
      const foundUser = await authenticateStaff(username, password);

      if (!foundUser) {
        setAuthError('Invalid credentials. Please check Username and Password.');
        setIsAuthLoading(false);
        return;
      }

      if (foundUser.role !== UserRole.STAFF) {
        setAuthError(`This account is for ${foundUser.role} role. Please use the correct login page.`);
        setIsAuthLoading(false);
        return;
      }

      onLoginSuccess(foundUser);
      if (foundUser.language) {
        setLanguage(foundUser.language);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setAuthError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Decorative orange circles */}
      <div className="absolute -top-[100px] -right-[80px] w-[350px] h-[350px] rounded-full bg-gradient-to-br from-orange-400 to-orange-500 opacity-90" />
      <div className="absolute -bottom-[60px] -left-[60px] w-[200px] h-[200px] rounded-full bg-gradient-to-br from-orange-200 to-orange-300 opacity-50" />

      {/* Back Button */}
      <button
        onClick={() => navigate('/in25ad/login')}
        className="absolute top-5 left-5 z-20 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/5 border border-black/[0.08] text-orange-900 font-['Barlow'] text-[13px] font-medium hover:bg-black/10 transition-colors"
      >
        <ArrowLeft size={16} />
        <span>Back</span>
      </button>

      {/* Login Card */}
      <div className="w-full max-w-md bg-white/75 backdrop-blur-[20px] border border-white/50 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08)] p-7 z-10 relative">
        {/* Branding */}
        <div className="text-center mb-10">
          <h1 className="font-serif text-[26px] font-bold text-orange-900 tracking-[2px] uppercase mb-1.5">
            {t('login_resort_name')}
          </h1>
          <p className="font-['Barlow'] text-[11px] text-orange-700/70 tracking-[3px] uppercase">
            {t('login_resort_subtitle')}
          </p>
          <div className="w-[50px] h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent mx-auto my-5" />
          <p className="font-['Barlow'] text-[13px] font-semibold text-orange-600 tracking-[3px] uppercase">
            {t('login_staff_title')} Login
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-['Barlow'] text-[11px] font-semibold text-orange-900/70 tracking-[2px] uppercase mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-orange-50 border-[1.5px] border-orange-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-gray-900 font-['Barlow'] text-[15px] placeholder:text-orange-300"
              placeholder="Staff ID"
              required
            />
          </div>
          <div>
            <label className="block font-['Barlow'] text-[11px] font-semibold text-orange-900/70 tracking-[2px] uppercase mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-orange-50 border-[1.5px] border-orange-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-gray-900 font-['Barlow'] text-[15px] placeholder:text-orange-300"
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-orange-400 hover:text-orange-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-['Barlow'] flex items-center gap-2">
              <span className="w-2 h-2 bg-red-600 rounded-full shrink-0" />
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={isAuthLoading}
            className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white font-['Barlow'] text-[15px] font-semibold tracking-[1px] py-4 rounded-xl shadow-[0_8px_25px_rgba(234,88,12,0.3)] hover:from-orange-700 hover:to-orange-600 disabled:opacity-70 flex justify-center items-center transition-all"
          >
            {isAuthLoading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Sign In →</span>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="font-['Barlow'] text-[11px] text-orange-900/35">
            {t('login_copyright')}
          </p>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Update StaffLoginPage.tsx to use StaffLoginPremium**

Replace the content of `pages/StaffLoginPage.tsx`:

```tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { StaffLoginPremium } from '../components/login/StaffLoginPremium';
import { useTranslation } from '../contexts/LanguageContext';

const StaffLoginPage: React.FC = () => {
  const { setLanguage } = useTranslation();
  const navigate = useNavigate();

  const handleLoginSuccess = (user: any) => {
    localStorage.setItem('furama_user', JSON.stringify(user));
    if (user.language) {
      setLanguage(user.language as any);
    }
    navigate('/staff');
  };

  return (
    <StaffLoginPremium
      onLoginSuccess={handleLoginSuccess}
      setLanguage={setLanguage}
    />
  );
};

export default StaffLoginPage;
```

- [ ] **Step 3: Verify login page renders**

Run: `npm run dev`
Navigate to `/staff/login` → verify:
- White background with orange decorative circles
- Glassmorphism login card
- Playfair Display resort name
- Barlow font on labels/inputs
- Orange gradient submit button
- Back button works → navigates to `/in25ad/login`
- Login works with valid credentials

- [ ] **Step 4: Commit**

```bash
git add components/login/StaffLoginPremium.tsx pages/StaffLoginPage.tsx
git commit -m "feat(staff): premium login page with orange/white glassmorphism design"
```

---

### Task 3: Update StaffHeader — Orange Gradient

**Files:**
- Modify: `components/staff/components/StaffHeader.tsx`

- [ ] **Step 1: Update mobile header gradient and colors**

In `StaffHeader.tsx`, replace the mobile header (line 20):

Old:
```tsx
<header className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-3 py-2 flex items-center justify-between h-12">
```
New:
```tsx
<header className="bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 px-3 py-2 flex items-center justify-between h-12">
```

Replace the role icon background (line 22):

Old:
```tsx
<div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-sm border border-white/30 shrink-0 ${isSupervisor ? 'bg-amber-600' : 'bg-indigo-600'}`}>
```
New:
```tsx
<div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm border-[1.5px] border-white/30 shrink-0 ${isSupervisor ? 'bg-amber-600' : 'bg-white/20 backdrop-blur-sm'}`}>
```

Replace the role label (line 25):

Old:
```tsx
<span className="text-sm font-bold text-white truncate">{roleLabel}</span>
```
New:
```tsx
<span className="text-sm font-bold text-white truncate font-['Barlow']">{roleLabel}</span>
```

- [ ] **Step 2: Update tablet header gradient and colors**

Replace the tablet header (line 43):

Old:
```tsx
<header className="backdrop-blur-md bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-4 py-2.5 shadow-lg border-b border-white/20 sticky top-0 z-[100]">
```
New:
```tsx
<header className="backdrop-blur-md bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 px-4 py-2.5 shadow-lg border-b border-white/20 sticky top-0 z-[100]">
```

Replace the tablet role icon (line 46):

Old:
```tsx
<div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md border border-white/30 ${isSupervisor ? 'bg-amber-600' : 'bg-indigo-600'}`}>
```
New:
```tsx
<div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md border-[1.5px] border-white/30 ${isSupervisor ? 'bg-amber-600' : 'bg-white/20 backdrop-blur-sm'}`}>
```

Replace the title and department (lines 50-51):

Old:
```tsx
<h1 className="font-bold text-base text-white">{isSupervisor ? 'Supervisor' : 'Staff Portal'}</h1>
<span className="text-[10px] text-white/70 font-bold uppercase tracking-widest">{roleLabel}</span>
```
New:
```tsx
<h1 className="font-bold text-base text-white font-['Barlow']">{isSupervisor ? 'Supervisor' : 'Staff Portal'}</h1>
<span className="text-[10px] text-white/70 font-bold uppercase tracking-widest font-['Barlow']">{roleLabel}</span>
```

Replace the alert button border (line 56 — the `animate-pulse` button):

Old: `bg-red-500` — keep as is (red alert is correct).

Replace the username span (line 60):

Old:
```tsx
<span className="text-sm text-white/80 font-medium">{user.name || user.username}</span>
```
New:
```tsx
<span className="text-sm text-white/80 font-medium font-['Barlow']">{user.name || user.username}</span>
```

- [ ] **Step 3: Verify header renders correctly**

Run: `npm run dev` → login as staff → verify:
- Header shows orange gradient (not indigo/purple)
- Avatar has glass effect (bg-white/20 + backdrop-blur)
- Department label in Barlow font
- Alert bell and logout still functional

- [ ] **Step 4: Commit**

```bash
git add components/staff/components/StaffHeader.tsx
git commit -m "feat(staff): orange gradient header with glass avatar"
```

---

### Task 4: Update StaffFilters — Pill Toggle + Orange Pills

**Files:**
- Modify: `components/staff/components/StaffFilters.tsx`

- [ ] **Step 1: Replace the entire StaffFilters component**

Replace the full content of `components/staff/components/StaffFilters.tsx`:

```tsx
import React from 'react';
import { ViewMode, ServiceTypeFilter } from '../types';

interface StaffFiltersProps {
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    serviceTypeFilter: ServiceTypeFilter;
    setServiceTypeFilter: (s: ServiceTypeFilter) => void;
    activeCount: number;
    deptCounts: Record<string, number>;
    showViewToggle?: boolean;
}

const DEPARTMENTS: ServiceTypeFilter[] = ['ALL', 'DINING', 'SPA', 'POOL', 'BUTLER', 'HOUSEKEEPING'];

export const StaffFilters: React.FC<StaffFiltersProps> = ({ viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter, activeCount, deptCounts, showViewToggle = true }) => {
    return (
        <div className="px-3 py-2 space-y-2">
            {showViewToggle && (
                <div className="flex bg-white rounded-[14px] p-1 shadow-sm border border-gray-100">
                    <button
                        onClick={() => setViewMode('ACTIVE')}
                        className={`flex-1 py-2.5 text-center font-['Barlow'] text-[13px] font-semibold rounded-[11px] transition-all ${viewMode === 'ACTIVE' ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-[0_4px_12px_rgba(234,88,12,0.25)]' : 'text-gray-400'}`}
                    >
                        Active
                        {activeCount > 0 && (
                            <span className={`ml-1.5 px-1.5 py-0.5 rounded-lg text-[11px] font-bold ${viewMode === 'ACTIVE' ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-400'}`}>
                                {activeCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setViewMode('HISTORY')}
                        className={`flex-1 py-2.5 text-center font-['Barlow'] text-[13px] font-semibold rounded-[11px] transition-all ${viewMode === 'HISTORY' ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-[0_4px_12px_rgba(234,88,12,0.25)]' : 'text-gray-400'}`}
                    >
                        History
                    </button>
                </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
                {DEPARTMENTS.map(type => (
                    <button
                        key={type}
                        onClick={() => setServiceTypeFilter(type)}
                        className={`snap-start px-3.5 py-[7px] rounded-[10px] text-xs font-semibold font-['Barlow'] whitespace-nowrap transition-all min-h-[36px] shrink-0 border-[1.5px] ${serviceTypeFilter === type ? 'bg-orange-50 border-orange-500 text-orange-600' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}
                    >
                        {type}
                        {deptCounts[type] > 0 && <span className="ml-1 text-[11px] font-bold opacity-70">{deptCounts[type]}</span>}
                    </button>
                ))}
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Verify filters render**

Navigate to staff portal → verify:
- View toggle is pill-style (not underline tabs)
- Active pill has orange gradient
- Department filters have rounded borders
- Active filter has orange outline + orange-50 background
- Counts display correctly

- [ ] **Step 3: Commit**

```bash
git add components/staff/components/StaffFilters.tsx
git commit -m "feat(staff): pill-style view toggle and orange filter pills"
```

---

### Task 5: Update StaffRequestCard — Playfair Room + Orange Buttons

**Files:**
- Modify: `components/staff/components/StaffRequestCard.tsx`

- [ ] **Step 1: Update the card container and status bar**

In `StaffRequestCard.tsx`, replace the STATUS_BAR constant (lines 18-22) — keep as is, amber/blue/emerald are correct.

Replace the outer div className (line 48):

Old:
```tsx
className={`bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all cursor-pointer overflow-hidden ${isFlashing ? 'ring-4 ring-red-500/20' : ''} ${isUrg ? 'border-l-4 border-l-red-500' : ''}`}
```
New:
```tsx
className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden ${isFlashing ? 'ring-4 ring-red-500/20' : ''} ${isUrg ? 'border-l-4 border-l-red-500' : ''}`}
```

- [ ] **Step 2: Update room number to Playfair Display**

Replace the room number span (line 57):

Old:
```tsx
<span className="text-[28px] font-black text-gray-900 leading-none">{req.roomNumber}</span>
```
New:
```tsx
<span className="text-[28px] font-black text-gray-900 leading-none font-serif">{req.roomNumber}</span>
```

- [ ] **Step 3: Update action buttons — Confirm to orange**

Replace the Confirm button (line 89):

Old:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading?.(req.id)} className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
```
New:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading?.(req.id)} className="flex-1 bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(234,88,12,0.2)] hover:from-orange-700 hover:to-orange-600 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
```

Replace the Chat button hover color (line 99):

Old:
```tsx
className={`flex-1 py-3 rounded-xl text-sm font-black border-2 flex items-center justify-center gap-2 active:scale-95 transition-all min-h-[48px] ${unreadCount > 0 ? 'bg-red-50 border-red-500 text-red-600 shadow-lg shadow-red-100' : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-400 hover:text-indigo-600'}`}
```
New:
```tsx
className={`flex-1 py-3 rounded-xl text-sm font-black font-['Barlow'] border-[1.5px] flex items-center justify-center gap-2 active:scale-95 transition-all min-h-[48px] ${unreadCount > 0 ? 'bg-red-50 border-red-500 text-red-600 shadow-lg shadow-red-100' : 'bg-white border-gray-200 text-gray-700 hover:border-orange-400 hover:text-orange-600'}`}
```

- [ ] **Step 4: Verify cards render**

Navigate to staff portal → verify:
- Room numbers show in serif font (Playfair Display)
- Confirm button is orange gradient
- Complete button remains emerald
- Chat button hover is orange (not indigo)
- Card borders are softer (gray-100)

- [ ] **Step 5: Commit**

```bash
git add components/staff/components/StaffRequestCard.tsx
git commit -m "feat(staff): playfair room numbers and orange action buttons"
```

---

### Task 6: Update BottomTabBar — Orange Active State

**Files:**
- Modify: `components/staff/components/BottomTabBar.tsx`

- [ ] **Step 1: Update active tab colors**

In `BottomTabBar.tsx`, replace the border-top (line 19):

Old:
```tsx
<nav className="fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
```
New:
```tsx
<nav className="fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-100 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
```

Replace the active color in the button (line 27):

Old:
```tsx
className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}
```
New:
```tsx
className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative ${isActive ? 'text-orange-600' : 'text-gray-300'}`}
```

Note: inactive changes from `text-gray-400` to `text-gray-300` for softer look.

- [ ] **Step 2: Verify bottom tabs**

Navigate to staff portal on mobile → verify:
- Active tab shows orange icon and label
- Inactive tabs are light gray
- Pending count badge still red

- [ ] **Step 3: Commit**

```bash
git add components/staff/components/BottomTabBar.tsx
git commit -m "feat(staff): orange active state for bottom tabs"
```

---

### Task 7: Update StaffListItem — Orange Selected State

**Files:**
- Modify: `components/staff/components/StaffListItem.tsx`

- [ ] **Step 1: Update selected state colors**

In `StaffListItem.tsx`, replace the outer div className (line 23):

Old:
```tsx
className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors border-b border-gray-100 last:border-0 ${isSelected ? 'bg-indigo-50 border-l-[3px] border-l-indigo-600' : 'hover:bg-gray-50'} ${isFlashing ? 'bg-red-50' : ''} ${isUrg && !isSelected ? 'border-l-[3px] border-l-red-500' : ''}`}
```
New:
```tsx
className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors border-b border-gray-100 last:border-0 ${isSelected ? 'bg-orange-50 border-l-[3px] border-l-orange-500' : 'hover:bg-gray-50'} ${isFlashing ? 'bg-red-50' : ''} ${isUrg && !isSelected ? 'border-l-[3px] border-l-red-500' : ''}`}
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/StaffListItem.tsx
git commit -m "feat(staff): orange selected state for list items"
```

---

### Task 8: Update MasterDetailLayout + MobileDetailView + OrderDetail

**Files:**
- Modify: `components/staff/components/MasterDetailLayout.tsx`
- Modify: `components/staff/components/MobileDetailView.tsx`
- Modify: `components/staff/components/OrderDetail.tsx`

- [ ] **Step 1: Update MasterDetailLayout border color**

In `MasterDetailLayout.tsx`, replace the left panel (line 38):

Old:
```tsx
<div className="w-[40%] max-w-[480px] border-r border-gray-200 bg-white flex flex-col h-full">
```
New:
```tsx
<div className="w-[40%] max-w-[480px] border-r border-gray-100 bg-white flex flex-col h-full">
```

- [ ] **Step 2: Update MobileDetailView header**

In `MobileDetailView.tsx`, replace the top bar (line 30):

Old:
```tsx
<div className="flex items-center gap-3 px-3 py-2 bg-white border-b border-gray-200 h-12 shrink-0">
```
New:
```tsx
<div className="flex items-center gap-3 px-3 py-2 bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 h-12 shrink-0">
```

Replace the back button (line 31):

Old:
```tsx
<button onClick={handleBack} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-gray-100 active:scale-90 transition-all -ml-1">
    <ArrowLeft size={22} />
</button>
```
New:
```tsx
<button onClick={handleBack} className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 active:scale-90 transition-all -ml-1 text-white">
    <ArrowLeft size={22} />
</button>
```

Replace the room number (line 34):

Old:
```tsx
<span className="text-lg font-black text-gray-900">Room {req.roomNumber}</span>
```
New:
```tsx
<span className="text-lg font-black text-white font-serif">Room {req.roomNumber}</span>
```

Replace the type/status badges (lines 35-36):

Old:
```tsx
<span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border tracking-widest ${getTypeStyle(req.type)}`}>{req.type}</span>
<span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold border ${getStatusStyle(req.status)}`}>{req.status}</span>
```
New:
```tsx
<span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-white/20 text-white border border-white/30">{req.type}</span>
<span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-white/20 text-white border border-white/30">{req.status}</span>
```

- [ ] **Step 3: Update OrderDetail action buttons**

In `OrderDetail.tsx`, replace the tablet Confirm button (line 42):

Old:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="flex-1 bg-indigo-600 text-white py-3.5 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none">
```
New:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="flex-1 bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3.5 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(234,88,12,0.2)] hover:from-orange-700 hover:to-orange-600 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none">
```

Replace the mobile Confirm button (line 70):

Old:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="w-full bg-indigo-600 text-white py-4 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50 disabled:pointer-events-none">
```
New:
```tsx
<button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white py-4 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(234,88,12,0.2)] active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50 disabled:pointer-events-none">
```

- [ ] **Step 4: Verify tablet and mobile detail views**

Test on tablet: select a request → detail panel shows → Confirm button is orange.
Test on mobile: tap a request → slide-in detail → orange header, glass back button, orange Confirm.

- [ ] **Step 5: Commit**

```bash
git add components/staff/components/MasterDetailLayout.tsx components/staff/components/MobileDetailView.tsx components/staff/components/OrderDetail.tsx
git commit -m "feat(staff): orange detail views with gradient headers and buttons"
```

---

### Task 9: Update StaffPortal Background + Type Badge Colors

**Files:**
- Modify: `components/staff/StaffPortal.tsx`
- Modify: `components/staff/services/staffUtils.ts`

- [ ] **Step 1: Update StaffPortal background colors**

In `StaffPortal.tsx`, replace the tablet layout background (line 82):

Old:
```tsx
<div className="h-screen flex flex-col bg-gray-50">
```
New:
```tsx
<div className="h-screen flex flex-col bg-[#fafafa]">
```

Replace the mobile layout background (line 111):

Old:
```tsx
<div className="min-h-screen bg-gray-50 flex flex-col pb-14">
```
New:
```tsx
<div className="min-h-screen bg-[#fafafa] flex flex-col pb-14">
```

- [ ] **Step 2: Update type badge colors in staffUtils**

In `components/staff/services/staffUtils.ts`, replace the `getTypeStyle` function (lines 27-36):

Old:
```ts
export const getTypeStyle = (type: string) => {
    switch (type) {
        case 'DINING': return 'bg-purple-100 text-purple-700 border-purple-200';
        case 'SPA': return 'bg-pink-100 text-pink-700 border-pink-200';
        case 'POOL': return 'bg-cyan-100 text-cyan-700 border-cyan-200';
        case 'BUTLER': return 'bg-orange-100 text-orange-700 border-orange-200';
        case 'HOUSEKEEPING': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
};
```
New:
```ts
export const getTypeStyle = (type: string) => {
    switch (type) {
        case 'DINING': return 'bg-amber-100 text-amber-800 border-amber-200';
        case 'SPA': return 'bg-pink-100 text-pink-800 border-pink-200';
        case 'POOL': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'BUTLER': return 'bg-purple-100 text-purple-800 border-purple-200';
        case 'HOUSEKEEPING': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};
```

Changes: DINING → amber (from purple), POOL → blue (from cyan), BUTLER → purple (from orange — avoid clash with primary orange), HOUSEKEEPING → emerald (from indigo). Text weights bumped to 800 for readability.

- [ ] **Step 3: Verify portal and badges**

Verify background is slightly warmer `#fafafa`. Verify type badges show correct colors across different service types.

- [ ] **Step 4: Commit**

```bash
git add components/staff/StaffPortal.tsx components/staff/services/staffUtils.ts
git commit -m "feat(staff): update portal background and type badge colors"
```

---

### Task 10: TypeCheck + Final Visual Verification

**Files:** None (verification only)

- [ ] **Step 1: Run TypeScript check**

Run: `npx tsc --noEmit`
Expected: No errors related to staff module changes.

- [ ] **Step 2: Run build**

Run: `npm run build`
Expected: Build succeeds with no errors.

- [ ] **Step 3: Full visual walkthrough**

Test checklist:
1. `/staff/login` — premium login page renders, back button works, login works
2. Staff portal mobile — orange header, pill toggles, orange filters, Playfair room numbers, orange Confirm buttons
3. Staff portal mobile — bottom tabs orange active state
4. Staff portal mobile — tap card → detail slide-in with orange header
5. Staff portal tablet — master-detail layout, list item selected state is orange
6. Staff portal tablet — order detail Confirm button is orange
7. Complete button is still emerald green (not changed)
8. Chat button hover is orange (not indigo)
9. Other login pages (`/admin-login`, `/driver-login`, etc.) still use shared StaffLogin — not affected

- [ ] **Step 4: Commit any fixes if needed**

```bash
git add -A
git commit -m "fix(staff): address visual issues from UI redesign review"
```
