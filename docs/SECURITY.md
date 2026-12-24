# Security notes

Klicqq BY MOE 0.01 includes a server-side account API. The development server binds to `127.0.0.1` by default, serves files from this project folder, stores account records and sessions in SQLite, and sends browser security headers. Account passwords are salted and hashed; sessions use an HttpOnly, SameSite cookie. Studio and Community content remains browser-local. This is a local backend foundation, not a production-ready public service.

The local account database is stored at `data/klicqq.sqlite` by default; set `KLICQQ_DB_PATH` to use a persistent host volume. Set `KLICQQ_COOKIE_SECURE=true` when serving through HTTPS. The SQLite API is provided by Node.js 24.15 or newer. The `node:sqlite` module is currently a release candidate in Node 24.

The video editor handles media in the browser. Treat files from people you do not trust as untrusted input, keep backups of important projects, and use an up-to-date browser and Node.js installation.

These safeguards reduce some common risks; they cannot guarantee that software is bug-free or impossible to attack. Before public launch, review the existing account and project APIs, host behind HTTPS, add operational monitoring and database backups, and prepare account recovery, email verification, privacy and terms pages, moderation, abuse reporting, and a security response process. Social data and media still use browser storage, and video calls are not available.

To report a problem while working on this project, record the affected page, the steps that reproduce it, the expected result, and what happened instead. Do not include passwords, private media, or other sensitive information in a report.
