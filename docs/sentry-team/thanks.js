// Stripe sends the buyer here with ?session_id={CHECKOUT_SESSION_ID}. The licence server hands back that checkout's key.
(function () {
  const SERVER = 'https://sophia-labs-fulfilment.superanjox.workers.dev';
  const $ = (id) => document.getElementById(id);
  const say = (t) => { $('status').textContent = t; };
  const sid = new URLSearchParams(location.search).get('session_id') || '';
  // Kept out of the address bar, so it is not shared by accident. A refresh still finds it in this tab.
  let keep = sid;
  try { if (sid) sessionStorage.setItem('checkout', sid); else keep = sessionStorage.getItem('checkout') || ''; } catch (_e) { /* storage off */ }
  if (sid) history.replaceState(null, '', location.pathname);
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(keep)) {
    say('This page needs the link Stripe opens after checkout. If you have paid, reply to your Stripe receipt and we will send your key.');
    return;
  }
  let tries = 0;
  async function look() {
    tries += 1;
    try {
      const res = await fetch(`${SERVER}/licence?session_id=${encodeURIComponent(keep)}`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (res.status === 200) {
        const hit = ((await res.json()).licences || []).find((l) => l.product === 'sentry-team' && /^SL1\.[\w-]+\.[\w-]+$/.test(l.licence));
        if (hit) { show(hit.licence); return; }
        say('This checkout was for a different product. Reply to your Stripe receipt and we will sort it out.');
        return;
      }
    } catch (_e) { /* try again below */ }
    if (tries >= 20) { say('This is taking longer than usual. Refresh in a minute, or reply to your Stripe receipt and we will send your key.'); return; }
    say('Waiting for Stripe to confirm your checkout…');
    setTimeout(look, Math.min(1000 * tries, 4000));
  }
  function show(key) {
    say('Here is your licence key.');
    $('key').value = key;
    $('key-box').hidden = false;
    $('copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(key); $('copy').textContent = 'Copied'; } catch (_e) { $('key').select(); $('copy').textContent = 'Selected: now copy it'; }
    });
    $('save').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([key + '\n'], { type: 'text/plain' }));
      a.download = 'xoras-sentry-team-licence.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }
  look();
})();
