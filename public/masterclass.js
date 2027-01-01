(function () {
  var $ = function (s) { return document.querySelector(s); };

  // Fecha y contador
  if (EDICION.dia) {
    $('[data-dia]').textContent = 'Masterclass: ' + EDICION.dia.toLowerCase();
    $('[data-espera]').textContent = 'Te esperamos el ' + EDICION.dia.toLowerCase() + ' en la Masterclass. ';
  }
  if (EDICION.hora) $('[data-hora]').textContent = EDICION.hora + ' ';
  if (EDICION.whatsapp) $('[data-wa]').href = EDICION.whatsapp;
  else $('[data-wa]').hidden = true;
  var fin = Date.parse(EDICION.inicio);
  if (fin > Date.now()) {
    var tic = function () {
      var s = Math.max(0, Math.floor((fin - Date.now()) / 1000));
      var v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
      for (var k in v) $('[data-r=' + k + ']').textContent = String(v[k]).padStart(2, '0');
      if (!s) { clearInterval(t); $('#reloj').hidden = true; }
    };
    $('#reloj').hidden = false;
    var t = setInterval(tic, 1000);
    tic();
  }

  // Testimonios: el video se abre acá mismo, sin salir de la landing
  var video = $('#video'), marco = $('#video div');
  if (video.showModal) {
    document.querySelectorAll('[data-video]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.video + '?autoplay=1&rel=0&playsinline=1';
        f.title = a.getAttribute('aria-label');
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        marco.replaceChildren(f);
        video.showModal();
      });
    });
    video.addEventListener('click', function (e) { if (e.target === video || e.target.tagName === 'BUTTON') video.close(); });
    video.addEventListener('close', function () { marco.replaceChildren(); });
  }

  // Registro: el mismo envío que hace la landing de MailerLite
  function suscribir(nombre, email) {
    return new Promise(function (ok, mal) {
      var cb = 'mlWebformSubmitted'; // MailerLite rechaza cualquier otro nombre
      var s = document.createElement('script');
      var limite = setTimeout(function () { listo(); mal(new Error()); }, 15000);
      function listo() { clearTimeout(limite); window[cb] = function () {}; s.remove(); }
      window[cb] = function (r) { listo(); r && r.success ? ok() : mal(new Error('rechazado')); };
      s.onerror = function () { listo(); mal(new Error()); };
      s.src = MAILERLITE + '?' + new URLSearchParams({
        'fields[name]': nombre, 'fields[email]': email, 'ml-submit': '1', ajax: '1', callback: cb, _: Date.now()
      });
      document.head.appendChild(s);
    });
  }

  var form = $('form'), btn = form.querySelector('button'), aviso = $('.aviso'), texto = btn.textContent;
  function avisar(m) { aviso.textContent = m; aviso.hidden = !m; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    var email = form.email.value.trim();
    var bien = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    form.email.setAttribute('aria-invalid', String(!bien));
    if (!bien) { avisar('Revisá el email: parece que le falta algo.'); form.email.focus(); return; }
    avisar('');
    btn.disabled = true;
    btn.textContent = 'Inscribiendo…';
    suscribir(form.nombre.value.trim(), email).then(function () {
      if (window.fbq) fbq('track', 'Lead');
      $('#landing').hidden = true;
      $('#gracias').hidden = false;
      window.scrollTo(0, 0);
      $('#gracias').focus({ preventScroll: true });
    }, function (er) {
      btn.disabled = false;
      btn.textContent = texto;
      avisar(er.message ? 'No pudimos inscribirte con ese email. Revisalo y probá de nuevo.' : 'No se pudo enviar. Revisá tu conexión y probá de nuevo.');
    });
  });
})();
