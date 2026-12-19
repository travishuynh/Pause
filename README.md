# Pause

A personal screen time app for iPhone. When you open an app you want to use less, Pause shows up first and tells you how many times you've opened it today and how long you've spent. You decide whether to go on.

- **Intentions:** limits by opens, by time, or both, with a streak for keeping them. Your total time also counts, split into opens, so short visits make up for long ones
- **Sessions:** timed blocks, scheduled or on demand, with [Foqos](https://github.com/awaseem/foqos) doing the actual blocking
- **Real numbers:** Screen Time totals sent by an Apple Shortcuts automation
- **XP and rewards:** you earn XP for keeping your limits and spend it on rewards you set

It's a web app with no framework, no runtime dependencies and no build step: plain JavaScript, Vercel Functions and Redis. One person, one private key, no accounts. You can look around with sample data from the sign-in screen.

Built with Claude.

## Put it on Vercel

Do this from a computer. It takes about 10 minutes.

1. **Make a private key.** Use a password manager to create a random password of at least 24 letters and numbers. Save it.
2. **Upload the project.** Either push this folder to a private GitHub repository and import it in Vercel, or run `npx vercel` inside the folder and accept the defaults. There is no build step.
3. **Add the key.** In the Vercel project, open Settings, then Environment Variables. Add `APP_KEY` with your key as the value, for Production.
4. **Add the database.** In the project, open Storage, choose Upstash for Redis, pick the free plan and connect it to this project. Vercel adds the database settings for you. The app looks for `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or the same two starting with `UPSTASH_REDIS_REST_`.
5. **Deploy again** so it picks up both. Use Redeploy in Deployments, or run `npx vercel --prod`.

## Put it on your iPhone

1. Open your Vercel address in Safari and sign in with your key.
2. Tap Share, then Add to Home Screen.
3. Open it from the Home Screen and sign in again.

Safari and the Home Screen app keep separate logins. You only need Safari's if you open the pause screen there.

## For Shortcuts (step 3)

Both requests are POST, with a JSON body and a header named `x-app-key` that holds your key.

| When | Address | Body | Reply |
|---|---|---|---|
| An app opens | `/api/open` | `app`: TikTok | `PAUSE` or `GO` |
| Every night, or for a past day | `/api/sync` | `activity`: the text, `date`: optional, `2026-12-14` | How many apps were read |

If the reply is `PAUSE`, open Pause from your Home Screen with the Open App action, or with Open URLs and `webapp://your-address/`. It shows the pause screen by itself. Run the nightly shortcut after that, so reading Screen Time doesn't hold up the pause screen. To use a browser instead, open `/pause?app=TikTok`.

## Work on it

- `npm test` checks the rules and the server.
- `npm run dev` runs it at http://localhost:3000 with throwaway data.
- `public/core.js` holds every rule: limits, streaks, XP and reading the Screen Time text.
- `public/pause.html`, `pause.js` and `pause.css` are the pause screen.
- `lib/store.js` finds app icons and categories through Apple's App Store search. No icons are stored in this repository.

After 90 days, a day keeps its total and the apps that had intentions. Other apps' minutes for that day are dropped so the app stays fast.
