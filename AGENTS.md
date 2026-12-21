<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep discovery gestures dedicated with shared width-aware decisions and cleanup for touch and buttons.
- Keep deterministic story photo and decorative path selection in `src/lib/story-presentation.ts`, separate from actual meetup data; never present illustrative paths as verified routes.
- Use `src/lib/meetups.ts` for shared validation and eligibility rules so forms and tests share one contract.
- Keep app mutations in authenticated `meetups.functions.ts`; enforce ownership and private link visibility in database policies.
- Keep the session provider in the root shell; public pages remain browsable and private actions require a real session.
- Store WhatsApp separately from public meetups so public discovery never returns private group links.
- Use flat route filenames and semantic styles in the global design system to keep navigation and presentation consistent.
- Store administrator roles outside profiles and block status in a protected moderation table to prevent self-escalation.
- Limit public reviews to participants of completed meetups and keep feedback and reports private with RLS.
- Keep profile action eligibility in `src/lib/profile-actions.ts`; navigate only after the profile mutation and session refresh succeed to avoid leaving failed saves.

- Use the shared Shadcn Calendar and time popover in `src/components/plan-datetime.tsx`; serialize to the existing local datetime field so validation stays unchanged.

- Covers and published story photos stay in private buckets with owner-only direct reads; public image handlers authorize the exact publication anonymously and validate its owner path before privileged download. Never accept a caller-supplied file path; use no-store so withdrawals take effect.
- Demo meetups accept join requests (they stay pending, having no organizer); do not display example badges or explanatory demo copy.
- Store profile photos in the private `profile-photos` bucket under the authenticated user's folder; verify ownership and file existence before saving the profile path.
- Keep discovery filters in URL search state and use shared `FilterSelect` controls so location, date and pace remain consistent across reloads.
- Keep pace-mismatch rules (`paceWarning`) in `src/lib/meetups.ts` and show them through the detail dialog so swipe, stories and buttons warn identically.
- Reuse `StoryViewer`/`StoryCanvas` in discovery, albums and memories so presentation stays consistent; CSS progress starts paused under reduced motion and manual navigation stops autoplay.
- Album stories are the viewer's own plans (organized or accepted), selected by `ownStories` in `src/lib/meetups.ts`; stories have no save action and `saved_stories` is unused.
- Person reviews go in `reviews` (both directions, gated by `can_review`), route ratings in `route_reviews`; profile averages come from `averageStars`.
- Keep join-request transport choices and their labels in `src/lib/meetups.ts` (`transportOptions`, `transportLabel`) so the request form and the organizer view never drift apart.
- Group My plans with `planStage` from `src/lib/plan-calendar.ts` and render each plan as one `PlanCard` holding its requests, so ownership stays visible.
- Remove requests from the sender's list via authenticated `removeRequest` and `dismiss_request` (`dismissed_at`), never physical deletion, so organizer attendance and review eligibility are preserved; allow rejected or past/cancelled plans only.
- Remove finished/cancelled organized plans only from the organizer’s list with `archiveMeetup` and `archive_my_meetup` (`organizer_archived_at`), preserving participant lists and history.
- Keep filter rules (bands, `matchesPlace`, `paceLevel`, waiting list) in `src/lib/meetups.ts`, day math in `plan-calendar.ts`, distance in `src/lib/geo.ts`; position stays in component state. Trek pace keeps stored values, labels only change.
- The database sets waiting list vs pending (`guard_request`); withdrawing uses `leave_meetup`, which promotes the oldest waiting request. Never set request status from the client. Withdrawn requests (`cancelada`) keep their row: `requestJoin` reactivates them through `rejoin_meetup`, and `blockingRequestIds` stops them hiding the plan in Descubrir.
- Plan share page is `/quedada/$id` via `getMeetup` and the anonymous `publicClient()`; never share the private WhatsApp link.
- Use stable mobile height and non-passive touchmove for horizontal swipes; leave vertical scroll native to avoid Safari cancellation and jumps.
- Discover cover (`home-cover.tsx`, root shell, `/` only) renders before the app and folds into the sticky header on `coverSwipe`; advance from the grid on `ob-tile-out` and finish on the cover's collapse animation to restore focus/scroll. Keep the logo centered, scale it with transforms rather than font-size, and fade it before collapse to avoid reflow and chasing the shrinking cover; show the cover once per app load.
- Personal memories use `meetup-memories.functions.ts`, `meetup_memories` and the private `meetup-memories` bucket; only the uploader reads them, and only organizers or accepted members of completed plans may add them. Use signed URLs and `set_meetup_memory_story` for one story per person and plan.
- Reuse `MemoriesPanel` for experience/organizer dialogs and `StoryViewer` image overrides for personal photos, so Albums and plan memories have the same view. `storyDismissSwipe` owns the downward-close rule; manual navigation stops autoplay without a pause button.
- Albums creation actions reuse `MemoriesPanel` after choosing a completed own plan; invalidate the shared memories query so photos and story covers update across entry points.
- Use the shared tag typography tokens for filter chips and status/photo badges so font size stays consistent across viewports.

- Finish swipe exits on transform completion, preserving release position; use keyed front cards and inert full-card previews for a seamless handoff.

- Use `EditMeetup`/`editMeetup` with shared validation, ownership, completed-plan guard and free-place concurrency checks; keep actions in one row.

- Use `AuthLink` and `auth-return.ts` for safe sign-in returns; restore discovery plans from the hash.
- Keep memory actions in one row; publish explicitly, separately from the draft.
- Render bundled photos through `responsiveImage` (`src/lib/responsive-image.ts`) so each view fetches a right-sized WebP; lighter copies live in `src/assets/optimized/` and are mapped in the generated `src/lib/image-variants.ts`, keyed by the original URL. Uploaded photos pass through untouched.
- Keep the first screen light: self-hosted font, plan detail and filter panel lazy-loaded, third-party tags added after load, so they never compete with the first image.

- Persist suggestion dismissals per viewer in `profile_suggestion_dismissals` with owner-only RLS and authenticated invitation functions; filter before ranking/limiting so hiding a suggestion never deletes a profile or affects another viewer.
- Keep cookie choices in the shared consent module and default signals first in the root head; gate optional analytics by its analytics purpose and subscribe to changes so refusals stop collection.
