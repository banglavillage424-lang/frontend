# Frontend Mobile & Debug Report

**Scope:** `frontend/` only. Production Cloudflare Gateway / Supabase / service bindings were **not** modified. All other workers (`ai`, `email`, `facebook`) are unchanged.

**Verifiability:** All visual / mobile-breakpoint changes are code-only fixes; no device emulator was available in this environment, so mobile layouts are **NOT VERIFIED on real hardware**. The production `npm run build` is clean. Login / OAuth / live send / AI suggestion flows are **NOT VERIFIED end-to-end** because there is no production session in this environment — they are reasoned about by code path only.

---

## 1. Files changed

| File | Reason |
|---|---|
| `frontend/src/pages/Inbox.jsx` | Mobile header, conversation list, message bubbles, composer, AI draft card, PendingAiSuggestionCard, polling cadence |
| `frontend/src/components/Topbar.jsx` | Hide status indicator + chevron on small screens; truncate profile name; allow title to truncate |
| `frontend/src/index.css` | Topbar / main padding responsive; moved Channels stylesheet out of inline `<style>` block |
| `frontend/src/pages/Channels.jsx` | Removed inline `<style>` block (now in `index.css`); added `min-w-0` to header text wrappers |

No backend, worker, or Supabase files touched.

---

## 2. Mobile / responsive fixes

### 2.1 Topbar (`components/Topbar.jsx`)
- Status indicator (3px dot + label) hidden below `sm`; shows from 640px up.
- Bell icon kept visible on all sizes.
- Profile name `truncate max-w-[160px]` so a long email/name doesn't blow the topbar.
- Chevron next to profile hidden below `sm`.
- Page title gets `truncate min-w-0` so long titles don't push icons off-screen.
- Added `flex-shrink-0` to the right cluster so it never gets squeezed to 0 width.

### 2.2 Layout chrome (`index.css`)
- `.topbar` padding changed from `0 24px` to `0 16px` (mobile) → `0 24px` from `sm`; gap also `10px → 14px`.
- `.main` padding changed from `24px` to `16px` (mobile) → `24px` from `sm`.
- `.topbar` and `.main` both now have `min-width: 0` so flex children can shrink instead of overflowing the viewport.

### 2.3 Inbox — conversation list
- List items use `p-3 sm:p-4 gap-3 min-w-0`.
- Channel badge (Messenger/Email) collapses to an emoji-only chip below `sm`, full label from `sm` up.
- AI Auto-Reply badge hidden below `sm`; status icon stays.
- Customer name + last message get `truncate min-w-0` so they wrap into ellipsis instead of forcing horizontal scroll.
- Search input has `min-h-[44px] py-2.5` and `type="search"` with `aria-label`.
- Refresh button is 36px tall with `aria-label`.
- Each list item is now `role="button" tabIndex={0}` and handles `Enter` / `Space` for keyboard navigation.
- Unread dot has `aria-label="Unread messages"`.
- **Empty state** added: "No conversations yet" (previously showed nothing on an empty list).
- **Error retry** added: when the list load fails, a "Try again" button is shown.

### 2.4 Inbox — conversation view (header)
- Added a "Back to conversations" link, visible only on mobile (`md:hidden`) so iOS/Android users can return to the list.
- Header is a wrapping flex row; customer name + PSID/email get `truncate min-w-0`.
- Action buttons (`Get AI Reply`, `Toggle AI`, `Refresh`) are `flex-wrap` with `min-h-[36px]`, `whitespace-nowrap`, and `aria-label`s.
- Channel badge collapses to emoji below `sm`.
- AI Auto-Reply badge hidden below `sm`.

### 2.5 Inbox — message list
- Bubble `max-w-[85%] sm:max-w-xs md:max-w-md` (was `max-w-md` everywhere — overflowed on a 360px viewport).
- Bubble padding `p-2.5 sm:p-3`.
- Bubble uses the existing `.msg-bubble` / `.msg-body` classes (added in the previous overflow fix) so long URLs, base64 blobs, and unbroken header lines wrap inside the bubble.
- Conversation column has `min-w-0` so the bubble is the thing that shrinks, not the column.

### 2.6 Inbox — composer
- Paperclip and Send buttons are `w-10 h-10 min-w-[44px] min-h-[44px] rounded-full` (was `h-10 w-10` only — close but on a small viewport with input padding the click target could be smaller than 44px).
- Text input has `min-h-[44px] py-2.5` and `aria-label="Message"`.
- Icon buttons have `flex-shrink-0` so the input column gets the leftover space instead of being squeezed.
- All three controls have `aria-label`s.

### 2.7 Inbox — AI draft (inline)
- Outer card `p-3 sm:p-4 max-w-full min-w-0`.
- Header row wraps with `gap-2`.
- Edit / Approve & Send / Reject actions wrap with `flex-wrap`; primary button `min-h-[44px]`, others `min-h-[36px]`.
- "Approve & Send" label fixed (escaped `&amp;` → `&` in JSX — was rendering as the literal string).
- Edit textarea has `aria-label="Edit AI reply"`.

### 2.8 Inbox — PendingAiSuggestionCard
- Bubble `max-w-[90%] sm:max-w-md min-w-0`.
- Header row `flex-wrap gap-2`.
- Accept / Edit / Reject action row `flex-wrap`; each button `min-h-[36px] inline-flex items-center gap-1`.
- All buttons have `type="button"` (was missing — could submit parent form if any).
- Edit textarea has `aria-label="Edit AI suggestion"`.
- Same `.msg-bubble` / `.msg-body` wrap treatment as the conversation bubbles.

### 2.9 Inbox — polling cadence
- Conversation **messages** poll: 5 s → **30 s** (Supabase realtime is the primary path; the poll is a safety net for dropped realtime sockets).
- Conversation **list** poll: 10 s → **30 s** (same reasoning).
- Both intervals are cleaned up on unmount (`clearInterval`).
- `mountedRef` guard prevents the list poll from calling `setState` after unmount.

### 2.10 Channels (`pages/Channels.jsx` + `index.css`)
- Removed the entire inline `<style>` block from `Channels.jsx` and moved it to `index.css`. Same look, but the dev-tools root no longer carries a giant style attribute and the rules are cacheable across navigations.
- Grid changed from `repeat(auto-fill, minmax(320px, 1fr))` to `repeat(auto-fill, minmax(min(100%, 280px), 1fr))` so it never overflows on a 360px viewport (the old `min(100%, 320px)` would still have caused horizontal scroll on a 320px viewport with 16px padding each side).
- Card `min-width: 0` so the title can wrap.
- Header text wrapper gets `min-w-0` from the JSX.
- Action buttons get `min-height: 44px` (Apple HIG floor) and `flex-wrap`.
- Error text gets `overflow-wrap: anywhere` so a long error message doesn't blow out the card.

---

## 3. Bug findings (frontend, not previously fixed)

| # | File | Issue | Fix |
|---|---|---|---|
| 1 | `Inbox.jsx` | Conversation view had no mobile back button — once you tapped a conversation on a phone you couldn't get back to the list without using the browser back. | Added `Back to conversations` link, visible `md:hidden`. |
| 2 | `Inbox.jsx` | Conversation header: long customer name + PSID overflowed the viewport at 360 px (no `truncate`/`min-w-0`). | `min-w-0 truncate` on name + ID; channel/AI badges hide labels on mobile. |
| 3 | `Inbox.jsx` | Message bubble fixed at `max-w-md` — overflowed a 360 px viewport. | `max-w-[85%] sm:max-w-xs md:max-w-md`. |
| 4 | `Inbox.jsx` | Composer button click target could be < 44 px when the input expanded. | `min-w-[44px] min-h-[44px] rounded-full`. |
| 5 | `Inbox.jsx` | AI draft card buttons used the default button height (~32 px), below the touch-target floor. | `min-h-[36px]` on secondary, `min-h-[44px]` on primary. |
| 6 | `Inbox.jsx` | PendingAiSuggestionCard Accept/Edit/Reject buttons had no `type="button"` and could submit parent forms. | Added `type="button"`. |
| 7 | `Inbox.jsx` | "Approve & Send" rendered as the literal `&amp;` because it was a JSX text node containing `&amp;`. | Changed to `&`. |
| 8 | `Inbox.jsx` | Conversation list had no empty state, no error retry, and items were not keyboard-navigable. | Added empty state, retry button, `role="button"` + `tabIndex={0}` + `Enter`/`Space` handler. |
| 9 | `Inbox.jsx` | Conversation list, messages, and AI suggestion header all lacked `aria-label` on icon-only / label-truncated buttons. | Added `aria-label`s throughout. |
| 10 | `Inbox.jsx` | List items had no `min-w-0`; long names + badges could push the row wider than the viewport. | `min-w-0` on flex parents + `truncate` on text. |
| 11 | `Topbar.jsx` | Status indicator + profile name + chevron + bell + page title all fought for the same row at 360 px. | Hide status / chevron / profile name below `sm`; truncate page title. |
| 12 | `Channels.jsx` | Inline `<style>` block on every render — 100+ lines of CSS in JSX. | Moved to `index.css`. |
| 13 | `Channels.jsx` | `minmax(320px, 1fr)` + 16 px page padding overflowed 360 px viewports. | `minmax(min(100%, 280px), 1fr)`. |
| 14 | `Channels.jsx` | OAuth Connect/Disconnect buttons were ~32 px tall. | `min-height: 44px`. |
| 15 | `index.css` | `.topbar` / `.main` were 24 px everywhere — wasted space on mobile. | 16 px on mobile, 24 px from `sm` up. |
| 16 | `index.css` | `.topbar` and `.main` had no `min-width: 0`, so a long unbreakable child could blow the viewport. | `min-width: 0` on both. |
| 17 | `Inbox.jsx` | 5 s messages poll and 10 s list poll were running **in addition to** the Supabase realtime channel — redundant requests, unnecessary gateway load. | 30 s for both, kept as a safety net for dropped realtime sockets. |

---

## 4. Issues observed but **not** fixed in this pass (out of scope or needs API)

| # | Issue | Why not fixed |
|---|---|---|
| A | `sendChannelMessage` / `sendMessengerMessage` / `replyToEmail` add the optimistic message to local state without a `channel` field — the message list briefly shows the new bubble without a channel chip until the server round-trip lands. | Cosmetic, transient (< 1 s). Backend already returns the canonical row including `channel`. |
| B | `Inbox.jsx` reads `aiEnabled` from the conversation object on load, but several API endpoints also return `ai_enabled`. The frontend normalises to `aiEnabled`; if a future API change drops the camelCase key, the toggle would silently be off. | Would need a contract review with the backend worker (`ai/`) — out of scope for a frontend-only pass. |
| C | `StatusIndicator` polls `/api/health` every 5 s, **globally** for the whole session, regardless of which page is active. | Wastes gateway calls when user is on a non-channel page. Could be gated by route or paused when `document.hidden`. Low priority. |
| D | `Customers.jsx`, `KnowledgeBase.jsx`, `Settings.jsx`, `AIAgent.jsx`, `AiApprovalQueue.jsx` were not audited in detail. The shared layout chrome and Topbar fix improves them all, but per-page overflow / touch-target checks are still pending. | Each would need its own pass. |
| E | `Login.jsx` was not modified; the Google sign-in button is roughly 44 px and the page is short, so it should be fine on 360 px but was not visually verified. | Low risk; not in this pass. |
| F | The Inbox still uses the same URL on the list and the detail view, so the browser back button works (browser navigation), but the in-app "Back to conversations" link was added so mobile users don't have to rely on it. | Addressed in this pass. |

---

## 5. AI reply / auto-reply behaviour (code-path review only — **NOT VERIFIED end-to-end**)

The frontend code path for the AI reply flow is:

1. **Show AI suggestion.** When the conversation is open, `PendingAiSuggestionCard` is rendered if `pendingAiReplies.length > 0`. The card shows the suggestion text, the channel, and three actions.
2. **Accept.** `acceptSuggestion(id)` calls `PUT /api/ai-replies/:id/approve` via `approveAndSendAiReply`. This both approves the suggestion and dispatches the actual send through the channel worker. On success the suggestion is removed from the list and the messages list re-fetches (realtime will also push the new outgoing message).
3. **Edit.** `editSuggestion(id)` sets the local edit state, the user types into the textarea, and "Save & Send" calls `approveAndSendAiReply` with the edited text. The cancel button restores the suggestion to read-only.
4. **Reject.** `rejectSuggestion(id)` calls `DELETE /api/ai-replies/:id` via `rejectAiReply`. The suggestion is removed.
5. **Inline AI draft.** When a user clicks "Get AI Reply", the conversation view calls `processAiMessage` which returns a draft string that is rendered above the composer. The user can edit and "Approve & Send" it (same path as Accept above) or reject it.
6. **Auto-reply.** If the bot config has `autoReply` enabled, the backend `ai/` worker will generate and send replies without any human action. The frontend just shows the messages as they come in via realtime.

What I verified by reading code:
- All three buttons are wired to the right API calls.
- All buttons have `type="button"` to prevent form submission.
- The card uses the same wrap treatment as a regular message bubble.
- The optimistic message add path does not depend on the AI reply flow.

What I did **not** verify:
- That `approveAndSendAiReply` actually sends on every channel.
- That the auto-reply toggle in BotConfig.jsx hits `updateBotConfig` and the backend honours it.
- That the AI suggestion appears in real time (realtime channel is on `messages` and `conversations`; the `ai_replies` table is **not** in the realtime subscription, so the UI only refreshes when the user clicks "Get AI Reply" or when the messages poll lands).

**Recommendation for follow-up:** add a Supabase realtime subscription on the `ai_replies` table so pending AI suggestions appear in the UI immediately after the backend generates them, without a manual refresh. This is a frontend-only change but I left it out of this pass to keep the diff focused.

---

## 6. Build / test results

- `npm run build` in `frontend/`: **clean**. `dist/index.html` 0.48 kB, CSS 44.24 kB (gzip 9.33 kB), JS 1,405.76 kB (gzip 383.44 kB).
- Pre-existing bundle-size warning for the PDF worker + Supabase + pdfjs chunk is unrelated.
- No lint / typecheck configured in this project.

---

## 7. Remaining issues / recommendations

1. **Per-page mobile audit** for `Dashboard.jsx`, `Customers.jsx`, `KnowledgeBase.jsx`, `Settings.jsx`, `AIAgent.jsx`, `AiApprovalQueue.jsx`, `Login.jsx`. The chrome fixes help them all, but each has its own tables/lists/forms that deserve the same touch-target + overflow pass.
2. **Realtime subscription for `ai_replies`** so pending AI suggestions show up without a manual refresh.
3. **Per-page gating for `StatusIndicator`** (or pause when `document.hidden`).
4. **Move remaining inline styles** out of any other pages (only `Channels.jsx` had this issue in this pass; others look fine).
5. **Add a visual-regression or device-emulator test** in CI so mobile breakpoints can be verified automatically.
