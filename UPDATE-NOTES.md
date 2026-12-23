## v0.1.33
- Removed Stories from profile tabs and added clear section icons.
- Added eight mouse resize handles around the video preview; dragging any edge or corner also adjusts the workspace panels.
- Kept the timeline collapsible while the preview changes size.
- Expanded the local video look library, added exposure, temperature, and hue controls, and added crossfade, fade, directional wipe, zoom, and blur transitions with adjustable duration. Transitions render in sequence playback and export.

## v0.1.30
- Compact Account settings headings, cards, forms, and session rows for a cleaner page.
- Keep the Video Studio preview size control visible on smaller screens and make it work for portrait, square, and feed formats.
- Keep account settings on the versioned backend route and refresh cached app assets.

## v0.1.29
- Renamed and compacted Account settings so the settings page no longer reads as a second profile or dominates the screen.
- Added a persistent desktop preview-size control to Video Studio. It defaults to the current 90% preview and lets creators resize it between 50% and 100%.
- Updated the launcher version check and API health response so the frontend and backend run from the same build.

## v0.1.28
- Fixed Meet mini-profile avatars so selected photos and avatars stay circular and correctly cropped.
- Added an explicit Video Studio project save action and kept rendered video export as a separate action.
- New accounts choose a nickname (used as their username) and select an avatar before continuing.
- Enforced the 15-day username change interval in the backend and show the next eligible change date in settings.
- Made history entries open the related post, profile, project, or video session, and tightened the history page layout.

## v0.1.27
- Added working Video Clipper color effects in the preview and exported clip.
- Added video insertion directly into the Canvas workspace from Elements, plus background image opacity control.
- Added selected-element quick actions for duplicate, crop adjustment, and delete; standardized sliders to a slimmer style.
- Added account settings for username and password changes, plus signed-in session review and sign-out of other sessions.
- Added a Profile settings entry from Meet and refreshed the app cache.


## 0.1.23
- Removed the Reposts count from the profile summary and made the signed-in avatar icons direct profile actions across the workspace.
- Moved History into the main dashboard Workspace menu as a dedicated page.
- Added a chronological activity feed with media/design thumbnails, per-item removal, and clear-history controls. History removal leaves source posts and projects intact.
- Expanded the activity feed to include community reactions, comments, follows, posts, stories, messages, group chats, drafts, shared work, designs, and video clips.

## 0.1.22
- Reset timeline styling when switching back to other profile categories.

## 0.1.21
- Limited public profiles to Posts, Shared work, Liked, and Reposts. Favorites and Bookmarks remain visible only to their owner.
- Added an owner-only History tab that combines available social activity, saved designs/templates, and video clips, and records new community actions with timestamps.
- Reflowed the history timeline for small screens.

## 0.1.20
- Wrapped Following and Followers totals on narrow screens so both list shortcuts remain visible.

## 0.1.19
- Made the profile Following and Followers totals open the corresponding list of people.
- Kept those list shortcuts unavailable to viewers who cannot access a private profile.

## 0.1.18
- Limited Delete to original posts authored by the signed-in user; shared and reposted cards use their own remove controls.
- Confirmed the Live view hides Meet navigation and profile panels, and the profile avatar shortcut opens the profile.

## 0.1.17
- Fixed horizontal page overflow and wrapped profile activity tabs into a clean layout.
- Restored the Klicqq Pro $9 per month pricing card on the home page.
- Kept liked, commented, favorited, bookmarked, and reposted activity in separate profile categories; Posts and its count include original posts only.
- Reduced startup work by removing duplicate feed rendering and deferring profile-photo checks until the page is responsive.
# KLICQQ BY MOE X — update notes

Updated 30 November 2026.

## 0.1.13

- Replaced profile photo uploads with a picker of 12 original illustrated Klicqq avatars. Avatar choices update consistently across the app and can be reset to initials.

## 0.1.12

- Refreshed Klicqq with a consistent professional visual system across Dashboard, Canvas, video, profile, and community pages.
- Replaced the signed-in email greeting with a friendly display name, removed the inactive pricing card, and polished the Dashboard hero controls.

## 0.1.11

- Reworked Live Studio sizing so the player and chat stay inside the page with clear spacing on desktop and stacked layout on smaller screens; hid the install prompt while Live is open and clarified the idle camera state.
- Removed Marketplace from Dashboard navigation, routing, cached app files, and the current product overview.

## 0.1.10

- Grouped Dashboard navigation by Create, Community & Assets, and Workspace; Trash now sits at the bottom of the Workspace group with unique icons for each destination.
- Added Klicqq Yard as the Dashboard label for Meet and restored Marketplace as a free Klicqq starter gallery without Wallet or checkout.
- Canvas now opens with its tools panel collapsed; click Templates to open it. Simplified the page selector so it reads `Page 1 of N`.
- Added an email-only remember option and browser password-manager autofill hints to sign-in; Klicqq does not save plaintext passwords.

## 0.1.9

- Reworked Live Studio into a clear camera and chat preview with a responsive single-focus layout; it states that the preview is local and does not broadcast.
- Removed Marketplace and Wallet navigation, pages, demo listings, checkout, ledger, and gift controls from the current product.

## 0.1.8

- Video Studio titles can now use the saved Brand Kit font and primary color from the text inspector.

## 0.1.7

- Added Live as its own Dashboard destination and removed it from Meet’s side rail; Meet and Marketplace are separate Dashboard destinations.
- Reworked Live into a responsive stream-player and chat layout, with clearer local-preview status and styled stream setup, controls, chat, and gifts.
- Reorganized Dashboard tools into a wider three-column layout for easier scanning.
- Added a built-in Story soundtrack picker with three original instrumental previews, track artwork, optional track sticker, and optional device upload. No external music catalog is connected, and the preview tracks do not include lyrics.
- Added pause and resume for Story playback and a trash icon on the owner’s Story tile. Stories moved to Trash remain recoverable.

## 0.1.6

- Added a direct `?view=live` preview route for opening Meet Live from shared dashboard navigation.

## 0.1.5

- Removed the stray K workspace shortcut from Meet’s navigation rail.
- Added Marketplace navigation to the dashboard and a direct route into the Marketplace.
- Moved Wallet into Marketplace tabs beside Browse and My listings. Demo sales and gifts now write one preview ledger, and the creator balance and activity view derive from that ledger.
- Added optional image, video, PDF, or ZIP attachments to local preview listings; a demo buyer can download an attached file after recording a demo order.
- Redesigned Live as a channel and stream viewing layout with title/category setup, chat, follow/share actions, local mic/camera controls, fullscreen, and gift choices. This remains a local camera preview; there is no public stream delivery.
- Kept all order and gift credits in a clearly marked preview ledger. No real payment, payout, or wallet funds are moved.

## 0.1.4

- Photo / video now asks whether to create a Feed post or a Story before opening the media picker.
- Story text can be added in multiple layers, styled, recolored, given a background, repositioned by dragging, and saved with the Story.
- Story sound can be previewed, trimmed by start/end, and adjusted for volume; saved sound settings follow the Story in its viewer.
- Instagram is a reference for interaction patterns; Klicqq uses its own interface and available device media rather than Instagram services or music catalog.

## 0.1.3

- Added multi-page Canvas projects with page switching, duplicate, add, and delete controls. Pages are included in the editable project backup.
- Added an optional 12 × 12 layout grid and 10 px snap-to-grid movement and resizing. Grid guides stay out of exported images.
- Renamed the creator community destination to **Meet** across the dashboard and Clipper navigation.
- Added Meet preview spaces for Live, Marketplace, and Wallet. Creators can draft local listings for templates, designs, and courses; sample listings show how the storefront could work.
- Added a local camera preview, preview chat, and gift affordance. Public live distribution, real gifts, checkout, wallet balances, and payouts are clearly marked as not connected; no real payment is processed.

## 0.1.2

- Added a blade mode: click a point inside a timeline clip to split there. Toggle with **B**.
- Added frame-by-frame playhead nudging with left/right arrows and dedicated controls. Choose 24, 25, 30, 50, or 60 fps.
- Added optional frame snapping for timeline trims and blade cuts.
- Added editing shortcuts: **S** split, **Delete** remove selected clip, and **Space** play/pause. Shortcuts pause while typing in fields.

## 0.1.1

- Hide empty Trash categories; show Studio projects and Stories headings only when deleted items exist in that category. Keep each item grouped under its source category.

## Product strategy revision

- Added the complete creator-first roadmap for video timeline, multi-page Canvas, global Brand Kit, Clipper handoff, AI assistance, teams, integrations, localization, rights, analytics, and enterprise governance.
- Sequenced capabilities behind reliability, customer evidence, readiness, and unit-economics gates; roadmap items are ambitions, not shipped features or fixed-date commitments.
- Documented the risks of feature bloat, heavy compute at $9/month, and distribution, with practical operating principles.
- Kept the current prototype status distinct from future plans.

## 0.0.2

- Carried forward the complete KLICQQ BY MOE 0.01 source, including the newer account backend, community, presentation, and studio updates.
- Added Fade, Slide in, and Zoom in entrance transitions for selected design layers with a replay control.
- Added per-clip Cut, Fade through, and Wipe transitions to Video Studio sequence preview and export.
- Excluded the private .env file and local account database from the shareable package.

## 0.0.1

Updated 30 November 2026.

## 0.9.14

- Added SQLite-backed sign-up, sign-in, and server sessions.
- Added account-scoped server storage and sync for saved design projects.
- Removed the floating history arrows from the Dashboard and sign-in page.
- Added the “One Klicqq solves everything” motto and a six-feature sign-in slider with a 20-minute interval.
- Restored explicit Sign out behavior after keeping the active profile session across navigation.
- Added follower and following lists with unfollow and block actions from the profile counts.
- Limited group creation and invitations to mutual followers and added group renaming.
- Kept voice messages working in direct chats and fixed their group-chat message handling.
- Documented that live video calls need a real-time signaling service, which is not part of this local prototype.
- Documented that the file:// copy has separate storage and does not run the app modules; use the local web preview to retain the signed-in session.


## 0.9.13

- Kept the active local sign-in session when opening or switching auth tabs; only the Sign out action clears it.
- Opened the profile from the saved session even if local account details cannot be read, preventing an unexpected sign-in screen for an active session.
- Verified JavaScript syntax and local route references after the session fix.


## 0.9.12

- Made the YouTube clipper export flow explicit: trimmed preview links include both start and end times; video downloads ask for a source file the user is authorized to edit, then render in the current page without an extra popup.
- Kept YouTube playback inside the official embedded player and clarified that a preview link is not a downloaded video file.
- Checked all JavaScript files for syntax errors and all local page asset/navigation references for missing files.


## 0.9.11

- Required sign-in before opening Design Studio, Video Studio, or Video Clipper; the requested studio page is restored after authentication.
- Gated Community publishing, stories, likes, comments, follows, sharing, messaging, groups, and profile changes for signed-out visitors while leaving browsing available.

- Renamed the dashboard’s primary launch buttons to Klicqq and added a quick-start popup for design, video, and creator discovery.

- Clarified the first market and created evidence-based release gates for customer proof, monetization, connected accounts, and scale.
- Reframed the dashboard headline around Klicqq’s connected design, video, and sharing workflow.

- Removed the Creator community and Back to dashboard links from the sign-in and sign-up page as requested.

- Added breathing room between dashboard projects and the subscription panel.
- Unified profile photo sizing and cropping so uploaded images stay centered and contained within avatar frames across pages.

- Enlarged the authentication page’s Creator community and Back to dashboard navigation buttons to match the supplied reference in both sign-in and sign-up states.

- Removed browser-default underlines from button-like links and sign-in controls across the shared Klicqq styles.

- Added guest access across Klicqq studios and Community without creating a demo account; sign-in and sign-up remain available through one shared Klicqq session.
- Replaced the default Moe account avatar with a clear Sign in action for signed-out visitors.
- Reorganized Design Studio project actions into the Project menu, removed duplicate toolbar actions, and cleaned up the repeated Background heading.

- Consolidated deleted studio projects and deleted or expired stories in the dashboard Trash, with shared restore and permanent-delete controls.
- Removed the separate Community story-trash screen and navigation item.

- Refined shared button and navigation hover, focus, and pressed states across the workspace and studios.
- Restyled profile sign-in and account creation with a responsive Klicqq welcome panel and clearer form controls.

- Fixed duplicate Community profile panels caused by overlapping asynchronous profile refreshes.
- Added a profile activity overview for design projects, saved Video Studio sessions, Community posts, and uploaded templates.
- Updated the displayed Klicqq monthly subscription price to $9.

- Video Studio project media now displays a generated frame thumbnail or a muted video still while thumbnails load.
- Added Creator Community links to the dashboard and studio/profile navigation.
- Added upload, change, and remove profile photo actions from the clickable profile chip and profile page. Profile photos are shared across Klicqq pages on the same browser and device, including migration of older Community photos.
- The identity database now upgrades safely when an older local profile database is present.

## 0.8.1

- Removed the local demo-account switcher; the header now shows only the active profile.
- Like and share actions update state without rebuilding the whole feed.
- Shared cards resolve both saved posts and built-in starter posts.

## 0.8.0

- Added post menus for sharing and copying links; post owners can delete with an icon-only action.
- Added private local post drafts with edit, delete, and resume actions.
- Profile panels show the creator’s posts and videos. Owners can choose saved designs and templates to share; visitors only see work shared with them.
- Copied post links open the matching post in the Community feed on the same local preview.

## 0.7.0

- Comments display author profiles and timestamps, with likes, threaded replies, author-only deletion, and mutual-follower sharing into the feed.
- Shared comment cards retain commenter attribution and link back to the author profile.

## 0.6.0

- Community messages now open an inline first-contact composer and create an accept/ignore request without a blocking popup.
- Added group creation, member selection, add-people controls, group text threads, and group voice notes.
- Added inline post comment entry and clearer empty states that direct visitors to discover creators.
- Calls between remote users remain unavailable without a live signaling service.

## 0.5.0

- Removed the separate Presentation Studio destination. The home and creator pages no longer link to it; the legacy URL now opens a 16:9 presentation canvas in Design Studio.
- Removed the standalone Audio & captions destination and its full-screen nested workspace. Audio, voiceover, and captions are accessed from the Video Studio editor panels; the old URL redirects there.
- Added browser voice narration preview, microphone voiceover recording, and microphone dictated captions inside Video Studio.
- Replaced browser-native message/comment prompts with Klicqq in-page dialogs and tightened story thumbnail clipping.

## 0.4.0

- Added story likes, comments, creator attribution, direct story sharing through chats or message requests, and story recovery in Community Trash. Expired stories are hidden after 24 hours and then filed in Trash.
- Added direct read-only story preview sharing from the Design Studio canvas and current Video Studio clip.
- Added back and forward controls across Klicqq pages and changed modal close controls to ×.

## 0.3.0

- Reworked Community into a creator feed with stories, suggested profiles, public/private profiles, follow requests, post reactions/comments, profile sharing controls, message requests, text conversations, and local voice notes.
- Moved Audio & captions entry into Video Studio; the homepage shortcut now opens the in-studio workspace.
- Added slide undo/redo and keyboard-driven presentation mode.

## New workspaces

- **Creator community:** local preview profiles, follow/unfollow, block, owner-controlled work sharing, mutual-follow collaboration chat, message requests with accept/ignore, and 24-hour image stories.
- **Presentation studio:** pitch, educational, and business proposal starters; editable and reorderable slides; multiple locally saved decks; portable backup import/export; browser print-to-PDF.
- **Audio and captions studio:** device speech playback, voiceover recording, WAV trim/filter/mix, browser-dependent audio extraction, microphone transcription when available, editable SRT/VTT, flat-color image keying, and video preview controls.
- **Video export notice:** browser codec selection, MP4 preference when available, explicit WebM choice when MP4 is unsupported, bitrate selector, and container-header validation before reporting an export.

## Design frames

Select a frame in **Elements → Frames**. The selected item panel has **Choose or replace photo**. After an image is chosen, Klicqq clips a separate editable image source to the frame and keeps the uploaded original intact. The editor now reports a decode error if a saved frame image cannot be reopened.

## Local preview limits

Community profiles and communication are stored only in the current browser; they do not connect to other devices. Voice/video calls between users are not implemented without an online signaling service. The included sample profiles let you explore both sides of follow and request flows. Microphone and transcription features depend on browser support and permissions. The browser video editor re-encodes a 30 fps preview canvas and may reduce resolution or frame rate. It does not guarantee MP4/H.264, HEVC, MOV, 4K, or lossless output. This build does not include generative object removal, automatic imported-file transcription, automatic translation, or editable PowerPoint export.

## KLICQQ BY MOE 0.01

- Pinned the local launcher to port 4177 so browser profile photos, projects, and other local data stay on the same origin.
- Mobile Video Studio displays the source video directly behind the editing overlay on phone layouts.
- Meet removes feed images matching the signed-in profile photo, including copies beneath posts by other authors.
- Story camera actions capture still photos and record video through device camera permissions.
- Windows launch is through `START KLICQQ.bat`; same-network preview is through `SHARE ON WIFI.bat`.
- Password reset email still requires SMTP credentials in a local `.env` file.

## Start

Install Node.js 24.15 or newer, double-click `START KLICQQ.bat`, and keep the server window open. The local address is `http://127.0.0.1:4177`.

## 0.1.14
- Renamed Klicqq Yard to Meet in the dashboard navigation.
- Added post likes, comment, favorite, bookmark, and repost totals with inline post deletion.
- Added private profile dashboard tabs for posts, shared work, stories, reposts, favorites, bookmarks, following, and followers.
- Private profiles and their posts, stories, shared work, saved collections, and relationship lists are now owner-only.
- Added the $9/month Klicqq Pro price as Coming soon; billing remains inactive.


## 0.1.15
- Added dedicated Liked and Commented views to member profile dashboards.
- Linked saved interactions back to their original posts, including reposts, so activity collections can reopen the content.
- Unified profile previews and profile pages so both show the same activity dashboard.


## 0.1.16
- Added Liked and Commented activity views and made shared repost IDs resolve to their source post in activity lists.
- Reused the same profile dashboard in profile previews and the full profile page.
- Fixed Meet view routing so profile dashboard links open the requested view.


## v0.1.24
- Removed the Reposts count and History tab from the profile page; History is available from Workspace navigation.
- Made the signed-in header and post composer avatars open the current user's profile.
- History lists local activity with available post/media/design thumbnails and supports removing individual entries or clearing the visible history without deleting original content.


## v0.1.25
- Removed Commented, Following, Followers, and History from profile category tabs.
- Public profiles show Posts, Shared work, Stories, Reposts, Favorites, Bookmarks, and Liked; private accounts keep those activity categories visible only to their owner.
- Added per-post and shared-post Public/Private controls, plus visibility controls for shared work.
- Public individual posts and shares are visible when the account is public; private posts and content on private accounts stay owner-only.


## v0.1.26
- Ellipsized long profile emails so they stay inside the profile card.
- Moved the $9 Klicqq Pro plan below the recent-projects section.
- Expanded working local video filters and added landscape, portrait, square, and 4:5 editing formats for social clips.
- Added text overlay duplication and bold controls; text layers can be dragged on the preview, edited, deleted, and restyled with saved font/weight settings.


## 0.1.33
- Canvas Videos now opens the video upload picker in place instead of navigating to Video Clipper.
- Canvas background images can be selected, repositioned with the mouse, and deleted from the canvas selection controls; offsets are saved with the design.
- Refined Account Settings styling and slimmed slider tracks and thumbs across Klicqq.

## 0.1.34
- Video effects and color controls now force an immediate live preview redraw when changed. Fixed a second preview renderer initialization error that could stop frames after a clip loaded.
- Captions now render as readable wrapped overlays on the preview and export, update immediately after import/add/dictation, and appear as timed caption bars on the timeline.

## 0.1.35
- Timeline ruler and empty timeline areas seek the playhead; clip and track bars are keyboard and pointer selectable. Track selection opens its related editing panel.
- Frame stepping waits for the seeked frame, FPS selection controls frame stepping, snapping, saved session settings, and export capture rate.
- Screen and Multiply blend modes now compose over a visible neutral backdrop in preview and export.
- Fixed timeline dock row sizing so timeline zoom and slow motion controls remain visible.

## 0.1.40
- Aligned video clips, effect lanes, and ruler marks to the same timeline scale; long clips no longer stop at a thumbnail width cap.
- Added duration-aware ruler labels and enough vertical space for the ruler, clip track, effect lanes, actions, zoom, and speed controls.
- Matched the profile menu link font size to the other menu options and refined Account Settings spacing and field hierarchy.
- Reviewed Canva, Video Studio, and Meet button wiring; primary editing actions are connected to their controls.


## 0.1.41
- Fixed the timeline zoom control so it scales clip and effect lane geometry instead of changing preview zoom; timeline zoom now saves with the session.


## 0.1.42
- Project media imports accept multiple videos and audio files; all video clips remain listed and placed on the timeline, with full filenames shown.
- Added mouse-trimmable timed lanes for text, captions, sound, and recorded voiceovers; timeline items can be selected and deleted from the timeline.
- Voiceovers start at the playhead and playback/export follow their saved timeline range.
- Added directional animated text and front/back layer ordering.
- Added persistent collapse and reopen controls for project media and properties; the full timeline can still collapse to its header.



## 0.1.43
- Compact, capped video clip widths so one long upload cannot push every other clip off-screen.
- Fit the initial timeline zoom to the visible editor width while keeping the zoom control manual afterward.
- Label each video block with its number and filename; clarify the text and sound lane names.
