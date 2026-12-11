(function () {
  function say(form, text, ok) {
    var el = form.querySelector('.form-msg');
    if (!el) {
      el = document.createElement('p');
      el.className = 'form-msg';
      form.appendChild(el);
    }
    el.textContent = text;
    el.setAttribute('data-ok', ok ? '1' : '0');
  }

  function post(url, data) {
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        return { ok: res.ok && j.ok === true, error: j.error };
      });
    });
  }

  function collect(form) {
    var o = {};
    new FormData(form).forEach(function (v, k) { o[k] = v; });
    o.slug = form.getAttribute('data-slug');
    return o;
  }

  function renderEntries(list, entries) {
    while (list.firstChild) list.removeChild(list.firstChild);
    entries.forEach(function (e) {
      var li = document.createElement('li');
      var who = document.createElement('strong');
      who.textContent = e.name;
      var msg = document.createElement('p');
      msg.textContent = e.message;
      li.appendChild(who);
      li.appendChild(msg);
      list.appendChild(li);
    });
  }

  function loadGuestbook(list) {
    var slug = list.getAttribute('data-slug');
    fetch('/api/guestbook?slug=' + encodeURIComponent(slug))
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok && Array.isArray(j.entries)) renderEntries(list, j.entries); })
      .catch(function () {});
  }

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var kind = form.getAttribute('data-form');
      var data = collect(form);
      if (kind === 'rsvp') {
        data.attending = data.attending === 'yes';
        data.party_size = Number(data.party_size || 1);
      }
      var url = kind === 'rsvp' ? '/api/rsvp' : '/api/guestbook';
      var btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      post(url, data).then(function (r) {
        if (btn) btn.disabled = false;
        if (r.ok) {
          say(form, kind === 'rsvp' ? 'Thank you! Your RSVP is saved.' : 'Thank you for signing!', true);
          if (kind === 'guestbook') {
            form.reset();
            var list = document.querySelector('[data-guestbook]');
            if (list) loadGuestbook(list);
          }
        } else {
          say(form, r.error || 'Something went wrong. Please try again.', false);
        }
      }).catch(function () {
        if (btn) btn.disabled = false;
        say(form, 'Could not reach the server. Please try again.', false);
      });
    });
  });

  var list = document.querySelector('[data-guestbook]');
  if (list) loadGuestbook(list);
})();
