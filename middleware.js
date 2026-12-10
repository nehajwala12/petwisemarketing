// middleware.js: the lock on a published packet (Vercel Routing Middleware). No matcher, so every request needs the cookie.
const PASSWORD = 'Timber-Quill-Quill-41';                            // the password chosen for the PetWise packets; written only here and in the README
const COOKIE = 'cs_access_petwise_analysis';                // one name for each packet and edition
const TOKEN = 'v22-' + '52b2c5894f617d15fdd21d543c7e8557';  // 32 random hex characters, new on every issue
const TITLE = 'PetWise eCommerce and Performance Marketing Analysis', KICKER = 'Confidential · Draft for discussion', MAX_AGE = 60 * 60 * 24 * 7, LOGIN = '/__access';
const has = r => (r.headers.get('cookie') || '').split(';').some(p => p.trim() === COOKIE + '=' + TOKEN);
const safe = v => typeof v === 'string' && v[0] === '/' && v[1] !== '/' && v.charCodeAt(1) !== 92 && !v.startsWith(LOGIN) ? v : '/';   // stay on this site
function page(error) {
  return new Response(`<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><meta name='robots' content='noindex,nofollow'><title>${TITLE} · CreditSwan</title>
<link href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope&family=IBM+Plex+Mono:wght@500&display=swap' rel='stylesheet'>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#F4EFE6;color:#16211F;font-family:Manrope,-apple-system,Segoe UI,sans-serif}
form{width:100%;max-width:380px;padding:32px;border:1px solid rgba(22,33,31,.14);border-top:4px solid #A98543;border-radius:4px}
.b,h1{font-family:Cormorant Garamond,Georgia,serif;font-weight:600;margin:0 0 22px}.b{font-size:24px}h1{font-size:25px;line-height:1.16}
.k,.f,button{font-family:IBM Plex Mono,ui-monospace,monospace;text-transform:uppercase}.k{font-size:10.5px;letter-spacing:1.5px;color:#1C4A45;margin:0 0 6px}
label{display:block;font-size:13px;margin-bottom:8px}input[type=password]{width:100%;font:inherit;font-size:16px;padding:12px 14px;border:1px solid rgba(22,33,31,.3);border-radius:4px;background:transparent;color:inherit}
input:focus{outline:1px solid #A98543;border-color:#A98543}button{margin-top:16px;width:100%;font-size:11px;letter-spacing:1px;padding:13px;border:0;border-radius:4px;background:#A98543;color:#16211F;cursor:pointer}
.e{margin:12px 0 0;font-size:13px;color:#5C2B2E}.f{margin:22px 0 0;font-size:10px;letter-spacing:1px;color:rgba(22,33,31,.55)}</style></head><body>
<form method='post' action='${LOGIN}' autocomplete='off'><p class='b'>CreditSwan</p><p class='k'>${KICKER}</p><h1>${TITLE}</h1>
<label for='pw'>Password</label><input id='pw' name='password' type='password' required autofocus><input type='hidden' name='next' id='next' value='/'>
<button type='submit'>Open</button>${error ? `<p class='e' role='alert'>That password is not right. Please try again.</p>` : ''}<p class='f'>Not for further distribution</p></form>
<script>document.getElementById('next').value = location.pathname.indexOf('${LOGIN}') === 0 ? '/' + location.hash : location.pathname + location.search + location.hash;</script></body></html>`,
    { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}
export default async function middleware(request) {
  const url = new URL(request.url);
  if (url.pathname === LOGIN && request.method === 'POST') {
    let pw = '', next = '/';
    try { const f = await request.formData(); pw = String(f.get('password') || ''); next = String(f.get('next') || '/'); } catch (e) {}
    if (pw !== PASSWORD) return page(true);
    return new Response(null, { status: 303, headers: { Location: safe(next), 'Set-Cookie': `${COOKIE}=${TOKEN}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`, 'Cache-Control': 'no-store' } });
  }
  if (has(request)) return url.pathname === LOGIN ? Response.redirect(new URL('/', request.url), 303) : undefined;   // undefined: carry on to the packet
  return page(false);
}
