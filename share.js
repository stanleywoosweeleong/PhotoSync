/* Header buttons: Aa text size (three steps, remembered) and the Woo Brothers share box
   (QR code, WhatsApp, Copy link). The QR code is drawn in index.html, so it works offline. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), t = s => window.PhotoSynI18n ? window.PhotoSynI18n.t(s) : s;
  const APP_URL = 'https://stanleywoosweeleong.github.io/PhotoSync/';
  const SHARE_MSG = "PhotoSyn Field Lab: see whether your crop's leaves gain or lose sugar today, from your local weather forecast. Free.";

  /* Text size: main content and footer scale with CSS zoom (html[data-textsize]); the header and tabs stay put. */
  const SIZES = ['Text size: normal', 'Text size: large', 'Text size: extra large'];
  const sizeBtn = $('sizeBtn');
  function showSize() {
    const z = Number(document.documentElement.dataset.textsize || 0);
    sizeBtn.setAttribute('aria-label', t(SIZES[z]));
    sizeBtn.title = t(SIZES[z]);
    sizeBtn.dataset.level = String(z);
  }
  sizeBtn.addEventListener('click', () => {
    const z = (Number(document.documentElement.dataset.textsize || 0) + 1) % 3;
    if (z) document.documentElement.dataset.textsize = String(z); else delete document.documentElement.dataset.textsize;
    try { if (z) localStorage.setItem('photosyn-textsize', String(z)); else localStorage.removeItem('photosyn-textsize'); } catch (e) {}
    showSize();
    window.dispatchEvent(new Event('resize')); // charts redraw at the new width
  });
  showSize();

  /* Share box */
  const dlg = $('shareDlg'), status = $('shareStatus');
  let back = null;
  const parts = () => document.querySelectorAll('body>header,body>nav,body>main,body>footer');
  function say(msg, err) { status.classList.toggle('error', !!err); status.textContent = msg; }
  function open() {
    back = document.activeElement;
    $('shareWa').href = 'https://wa.me/?text=' + encodeURIComponent(t(SHARE_MSG) + ' ' + APP_URL);
    let native = false; try { native = !!navigator.share && window.top === window; } catch (e) {}
    $('shareMore').hidden = !native;
    say('');
    parts().forEach(n => n.inert = true);
    dlg.hidden = false;
    setTimeout(() => $('shareClose').focus(), 30);
  }
  function close() {
    dlg.hidden = true;
    parts().forEach(n => n.inert = false);
    if (back && back.focus) back.focus();
  }
  $('shareBtn').addEventListener('click', open);
  $('shareClose').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) close(); });
  $('shareCopy').addEventListener('click', () => {
    const el = $('shareUrl');
    const fallback = () => {
      el.focus(); const r = document.createRange(); r.selectNodeContents(el);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      say(ok ? 'Link copied' : "Couldn't copy automatically. The link is selected; copy it from there.", !ok);
    };
    try { navigator.clipboard.writeText(APP_URL).then(() => say('Link copied'), fallback); } catch (e) { fallback(); }
  });
  $('shareMore').addEventListener('click', () => {
    navigator.share({ title: 'PhotoSyn · Field Lab', text: t(SHARE_MSG), url: APP_URL }).catch(() => {});
  });
  window.addEventListener('photosyn-language-change', showSize);
})();
