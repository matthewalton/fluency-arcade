# Accounts live in our own Postgres, signed in with OAuth through Better Auth

Signing in adds the game's first backend. The game stays fully playable as a **guest**: signing in only adds features (progress that follows the player across devices, word history).

- **Database**: Postgres, provisioned as Neon through the Vercel Marketplace on the existing Vercel project. Schema and migrations are Drizzle, kept in the repo.
- **Auth**: Better Auth, OAuth only (Google, GitHub, Discord), no passwords. Users, sessions and linked provider accounts are rows in our own database, not in a hosted auth service. A provider joins an existing account when it reports the same verified email, or when a signed-in player links it from the account menu. Linking a provider that already has its own account is refused rather than merging the two users.
- **Guest data** (superseded by ADR 0008: guests keep nothing and there is no guest merge): guests keep using localStorage. While signed in, any guest progress in the browser is merged into the account and then deleted from the browser: a guest best score only fills a minigame the account has no score for, so an account best is never replaced (a shared browser can't overwrite it); word history is added. The account is the source of truth while signed in, and nothing is written to the browser. After signing out, the browser tracks guest progress again from zero.

## Why

Vercel may not be the long-term host. Plain Postgres plus a library that stores auth in our own tables means leaving Vercel is a connection-string change and a data dump, not an auth migration. Hosted auth (Clerk) and Supabase auth were rejected for that lock-in, and because drop-in auth widgets clash with the pixel style; the sign-in screens are ours.


## Update: the session is read on the server (#248)

Pages read the session on the server, in the Suspense hole that renders each screen, and pass the account's data down from there (ADR 0018). The browser's Better Auth client is kept for signing in, linking a provider, signing out and deleting the account.

## Update: the mobile app signs in through Better Auth's Expo plugin (#505)

The mobile app signs in through Better Auth's Expo plugin and calls API routes that wrap the server actions' functions. The server adds the plugin (`@better-auth/expo`) and trusts the app's `fluencyarcade://` scheme; it keeps cookie sessions, and the app's plugin keeps the cookie in the device's secure store and sends it with each call, so there is no token or session code of our own. The OAuth callback stays the web's `/api/auth/...` route, so the providers' settings don't change. The app can't call server actions, so each write or read it needs is a route handler under `src/app/api` that calls the same function as the web's server action (README: Mobile app lists them); the web keeps its server actions. Changing the username, linking a provider and deleting the account stay on the web until the store release (#507).

## Update: Sign in with Apple (#660)

Apple is the fourth provider, after Google, GitHub and Discord, on the web's sign-in panel, the account page's sign-in methods and the mobile app's sign-in screen. Unlike the others, its web buttons show only when `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` are set, because Apple accepts only HTTPS return URLs and local dev and the browser tests have no keys. The app always shows it: it can tell only through an extra route, and it reaches only the production server, which has the keys. Same verified email joins the same account as with the others; a player who hides their email behind Apple's relay address gets a new account and can link it from the account page. The client secret is a JWT signed with the Apple key, which Apple caps at 6 months, so it is made by hand and renewed twice a year (README: Accounts) rather than signed by our code. Apple returns with a form POST from `https://appleid.apple.com`, which the server trusts. The app uses the same browser-sheet flow as the other providers; the native Apple sheet (`expo-apple-authentication`) and Apple's own button styles wait for the store release (#507), as free Apple ID signing can't use the Sign in with Apple capability.

## Update: email and password (#699)

Players can also make an account with an email and a password (Better Auth's own email and password, at least 8 characters), on the web's sign-in panel and the mobile app's sign-in screen, next to the providers. This replaces "no passwords" above.

- **The email is confirmed before the first sign-in** (`requireEmailVerification`): the confirm link signs in and opens the hub, and signing in before confirming sends it again. Otherwise someone could claim another person's email and then be joined to their Google account when they sign in with it; Better Auth also refuses to join a provider to an account whose email isn't confirmed.
- **Nobody learns which emails have an account.** A sign-up with an email that has one answers like any other ("check your email"), and its owner gets an email saying to sign in the way they did before or to add a password with FORGOT PASSWORD?. FORGOT PASSWORD? always says a link was sent.
- **A reset adds a password** to an account that had none, so an account made with Google can add email and password. Better Auth's reset makes no session: after saving, the player signs in with the new password.
- **Emails are sent by Resend**, from `hello@fluencyarcade.com`, plain English text with one link (ADR 0023). Without `RESEND_API_KEY` the server logs the link instead, so tests, CI and demos never send real email.
- New accounts are named "Player", so the username made from the name (#364) never shows part of an email.
