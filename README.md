# KLICQQ BY MOE X

KLICQQ BY MOE X is a creative workspace for design, video, presentations, and creator community. Meet Live is a local camera and chat preview that adapts to desktop and mobile; it does not broadcast.

See [PRODUCT.md](PRODUCT.md) for the product strategy and [PRODUCT-ROADMAP.md](PRODUCT-ROADMAP.md) for the staged capability plan, release gates, and risks.

The current prototype is a browser-based editor in `editor.html`. Projects are cached in IndexedDB and sync to the signed-in account’s Neon Postgres server storage when the backend is available. Existing projects from the earlier local-storage prototype are migrated on first load. Use **Download project** to keep a portable `.klicqq` backup that can be imported from another browser or device.

Page behavior lives in separate JavaScript files: `dashboard.js`, `editor.js`, `video.js`, and `clipper.js`. The video studio supports local clips, Cut / Fade through / Wipe transitions between clips, text overlays with animated looks, audio tracks, session recovery in IndexedDB, and browser-supported video export. The design editor adds Fade, Slide in, and Zoom in entrance transitions for selected layers. Video Studio title text can use the saved Brand Kit font and primary color. The Video Clipper can preview and trim a YouTube video through YouTube's official embedded player, then copy a start/end-limited preview link without downloading the video. Downloading a clip still requires an authorized source file. The pages load these directly, so no build step is needed for local development.

## Expanded local preview

- `social.html` provides local creator profiles, follow/unfollow, block, 24-hour stories with likes, comments, sharing, owner deletion and story trash, read-only design/video work previews, message requests with accept/ignore, direct message threads, follower/following lists with unfollow and block actions, mutual-only group invitations, group renaming, voice messages in direct and group chats, group chats with member management, threaded comments with author profiles, likes, replies, mutual-follower sharing, and owner deletion. Posts now have Share post, Copy post link, and icon-only delete controls; the composer can save and restore private drafts. Profiles show posts and videos, and let owners choose which saved designs and templates to share. Members can choose from 12 illustrated profile avatars, reuse the selection across the app, or switch back to initials. Meet posts support likes, comments, favorites, bookmarks, reposts for mutuals, and owner deletion. Private profiles expose their posts, stories, saved collections, shared work, and relationship lists only to their owner. The header shows only the active profile; sample creators appear only as community accounts for local exploration. Sign-in and design projects use the Neon Postgres backend on the server. Video sessions, uploaded media, social content, and messages still stay in this browser and are not yet shared across devices. Voice messages are saved locally in this browser. Live video calls between different users need a real-time signaling service, which this local preview does not include. Work stays private until its owner shares it; both creators must follow each other to see shared work and start direct collaboration chat.
- Video Studio shows a clip frame thumbnail in the project media list when the browser can decode the clip.
- `story-share.js` adds a direct Share to story action to Design Studio and Video Studio. It stores a separate read-only story preview; viewers do not receive the editable project. Story previews remain until the 24-hour expiry and can be restored from Story trash when deleted or expired.
- Presentation layouts now open as 16:9 canvases inside Design Studio; there is no separate presentation destination.
- Video Studio contains audio mixing, device voice narration, microphone voiceover recording, caption entry, and subtitle import/export in its editor panels. The old `media-studio.html` address redirects into Video Studio. Device speech recognition only supports microphone dictation in this preview; it does not automatically transcribe an imported video or machine-translate subtitles.
- Video Studio checks available MediaRecorder formats and asks you to select WebM when MP4/H.264 is unavailable. It reports its 30 fps preview-canvas render and selected bitrate. This render can reduce source resolution or frame rate, so it is not a source-quality master. No H.265, MOV, or 4K claim is made.

These additions are a local prototype, not a complete Canva replacement or production social service. Video and voice calls between users are not available until a secure online signaling service is added. Browser speech, microphone, media codecs, and processing limits vary by device. General AI background removal, generative object removal, automatic translation, automatic transcription of imported files, and dependable MP4/H.264 transcoding are not included. Editable PowerPoint export is not included.

## Sign-in requirements

Visitors can browse Klicqq while signed out. Creating or editing in Design Studio, Video Studio, and Video Clipper, and Community actions that publish or change content require signing in or creating an account. After sign-in, Klicqq returns to the page the visitor was trying to use. A signed-in session uses a server-issued HttpOnly cookie for up to 14 days, or until the user signs out. If local profile details cannot be read, Klicqq still opens the profile from the saved session. Accounts and saved designs are stored on the configured Klicqq server. This folder runs locally by default and is not publicly hosted.

## Media integrity

Original uploads are opened for preview or decoding and are not overwritten or automatically compressed. Editing data is stored separately in browser storage. Audio and image operations create separate downloads. Video Studio re-encodes browser preview frames, so its output is lossy and may not retain original resolution or frame rate. Do not describe it as lossless or original-quality. Review the export notice and selected format/bitrate before rendering, and keep the original file as your master.

## Run locally

Install Node.js 24.15 or newer, copy `.env.example` to `.env`, and set `DATABASE_URL` to the pooled Neon connection string from your project dashboard. Then run `npm install` once and `npm run dev`. Open `http://127.0.0.1:4177`. The API applies [db/schema.sql](db/schema.sql) on startup; you can also paste that file into Neon’s SQL Editor to create the same tables manually.

**Important:** Do not open `index.html`, `editor.html`, or `video.html` by double-clicking them. The pages use JavaScript modules and browser storage, which may be blocked when loaded from a `file://` address. Start the local server first, then use the `http://127.0.0.1:4177` address.

## Security and privacy

The development server listens on `127.0.0.1` by default and stores accounts and design projects in Neon Postgres. Most media and Community data still stay in this browser. See [SECURITY.md](SECURITY.md) and [DEPLOYMENT.md](DEPLOYMENT.md) for the current limits and publishing requirements.

Profile dashboards include posts, shared work, stories, reposts, favorites, bookmarks, liked posts, commented posts, following, and followers. Activity lists resolve posts shared through reposts back to their source.


## Project layout

- public/ contains the landing page, app pages, browser scripts, styles, media, and manifests.
- server/ contains the Node API and local development server.
- db/ contains the Neon Postgres schema.
- scripts/ contains database utilities.
- docs/ contains product and deployment notes.

Sign-in and account creation are separate at /login and /signup (also available as /login.html and /signup.html).
