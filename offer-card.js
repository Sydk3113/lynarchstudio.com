(() => {
  const card = document.querySelector('#new-year-offer');
  if (!card) return;
  const expires = Date.parse('2027-02-01T00:00:00+05:30');
  const key = 'lynarch-new-year-appliances-2027-dismissed';
  const sessionKey = 'lynarch-new-year-appliances-2027-seen';
  let dismissed = false;
  let seen = false;
  try { dismissed = localStorage.getItem(key) === '1'; } catch (_) {}
  try { seen = sessionStorage.getItem(sessionKey) === '1'; } catch (_) {}
  if (Date.now() >= expires || dismissed || seen || location.hash) return;
  let timer;
  const dismiss = () => {
    card.hidden = true;
    clearTimeout(timer);
    try { localStorage.setItem(key,'1'); } catch (_) {}
  };
  card.querySelector('[data-offer-close]').addEventListener('click', dismiss);
  card.querySelector('[data-enquiry]').addEventListener('click', dismiss);
  const show = () => {
    if (Date.now() >= expires) return;
    if (document.hidden || document.querySelector('dialog[open]') || Array.from(document.querySelectorAll('video')).some(video => !video.paused && video.getBoundingClientRect().top < innerHeight && video.getBoundingClientRect().bottom > 0)) {
      timer = setTimeout(show, 2500);
      return;
    }
    card.hidden = false;
    try { sessionStorage.setItem(sessionKey,'1'); } catch (_) {}
  };
  timer = setTimeout(show, 8000);
})();
