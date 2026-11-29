# Protlys Website v5 — Release record

## Deployment
- Repository: `protlysbeverage/protlys-website`
- Production branch: `main`
- Domain: https://protlys.com
- Vercel project: `protlys-website`
- Latest deployment commit: `22575ef5f072712888c348ea418f5fd1127d5c11`
- Production deployment: `dpl_2JX251s2W1KiqrCGPJdwwHdhhEz1`
- Vercel reported the deployment READY and assigned `protlys.com` and `www.protlys.com`.

## Included
- Responsive light/dark marketing website with locally hosted Protlys logo.
- Product introduction for Protein Milk and Protein Yoghurt without unverified protein numbers.
- Adult protein reference calculator and label-based serving/comparison tools.
- Hub portal linking to Feed, Movement, Challenges, Protein Calculator, Dashboard, Relaxation, Leaderboard and Invitations.
- Local browser share-card maker; it is explicitly user-entered and not synced to Hub.
- Hub's authenticated ShareCard workflow remains available at hub.protlys.com for live account data.
- Breathing timer, support/contact, Blog Coming Soon, Privacy and Terms routes.
- Google Play official badge artwork; no App Store badge while the iPhone app is unreleased.
- Sitemap, robots, Organization structured data and static regression script/workflow.

## Intentionally not represented as live website data
- Public Hall of Fame: safe empty state only. Hub's current leaderboard requires authentication and its group-step privacy rules; no public endpoint or public opt-in setting was implemented in this website-only release.
- Personal steps, account data, feed posts, challenges and group activity are not copied into the marketing site. They open the actual Hub web app.

## Verification status
- Vercel production build: READY.
- Vercel preview build: READY.
- JavaScript parse check: PASS.
- Static route, anchor and Hub deep-link assertions: PASS.
- Production domain assignment/verification: Vercel reports both domains verified and assigned.
- Runtime function error logs: none found (the site is static; this does not replace browser monitoring).
- Not verified: interactive browser QA, Android/iOS device checks, 320/360/768/1280/1536 screenshots, Lighthouse scores, screen-reader manual audit, live mail-client behaviour, real Hub sign-in and authenticated workflows, legal review, final product photography.
- Vercel project Git auto-deploy connection to the production project is not confirmed. Current production release was deployed from the GitHub `main` commit using a direct Vercel Git-source deployment.

## Follow-up
1. Complete browser/device QA and Lighthouse.
2. Confirm live Hub deep links and auth redirects from mobile browsers.
3. Add a privacy-reviewed public Hall of Fame API and member opt-in only in a separate Hub change.
4. Replace product illustrations with approved photos and validated nutrition labels.
5. Complete legal review of Privacy and Terms.
6. Configure automatic Vercel Git deployments for the production project.
