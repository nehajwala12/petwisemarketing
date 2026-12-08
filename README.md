# PetWise · Performance marketing 2026 · v1.0

CreditSwan intelligence packet for PetWise leadership. Refreshed 8 Dec 2026. Confidential.

## Password

`Timber-Quill-Quill-41`

The password lives in two places only: this README and `middleware.js`. It is not in the packet.
To change it, edit the `PASSWORD` line in `middleware.js` and this README, then deploy again.

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The packet: one self-contained page with ten tabs |
| `middleware.js` | The password lock. Every page asks for the password until the reader enters it |
| `vercel.json` | Headers that keep the site out of search engines and out of other sites' frames |
| `package.json` | Tells Vercel the middleware is an ES module |
| `robots.txt` | Asks crawlers to stay away |
| `.vercelignore` | Keeps this README off the deployed site |

## Deploy

1. Open Terminal.
2. Paste this line and press Return:

   ```bash
   cd "/Users/vidyajwala/Desktop/PETWISE/petwise-perf-marketing-packet-v1.0" && npx vercel --prod
   ```

3. Answer the prompts. Choose your own team, and when asked to link to an existing project, say **No** the first time and name it `petwise-perf-marketing`. On later issues, say **Yes** and pick `petwise-perf-marketing`.
4. Open the Production link Vercel prints in a private window. The password page should appear. After the password, the packet opens on the Overview tab.

## How the lock behaves

- Without the access cookie, every path returns the password page with status 401.
- The right password sets a cookie for seven days and opens the page the reader asked for. The cookie holds a random token, never the password.
- The token changes with every issue, so each new version asks every reader once.
- The lock exists only on the deployed site. `index.html` opened from this folder asks for nothing, so share the link, never the file.

## Next issue

Rebuild `index.html`, raise `cs-version` in its head, put a new random token in `middleware.js` (32 hex characters after `v10-`) and deploy again to the same project.
