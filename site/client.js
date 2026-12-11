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

  function collect(form) {
    var data = { kind: form.getAttribute('data-kind'), payload: {} };
    new FormData(form).forEach(function (value, key) {
      if (key === 'name' || key === 'email' || key === 'website') data[key] = value;
      else if (String(value).trim() !== '') data.payload[key] = value;
    });
    return data;
  }

  document.querySelectorAll('form[data-kind]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(collect(form)),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (j) {
            return { ok: res.ok && j.ok === true, error: j.error };
          });
        })
        .then(function (r) {
          if (btn) btn.disabled = false;
          if (r.ok) {
            say(form, 'Thank you! We got your message and will reply by email soon.', true);
            form.reset();
          } else {
            say(form, r.error === 'Request too large'
              ? 'That is a lot of text. Please shorten the story a little and try again.'
              : (r.error || 'Something went wrong. Please try again.'), false);
          }
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          say(form, 'Could not reach the server. Please try again.', false);
        });
    });
  });
})();
