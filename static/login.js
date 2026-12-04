'use strict';
(() => {
  const form = document.getElementById('login-form');
  const pw = document.getElementById('password');
  const code = document.getElementById('code');
  const btn = document.getElementById('login-btn');
  const err = document.getElementById('login-error');
  const pwToggle = document.getElementById('pw-toggle');
  const stage = document.getElementById('stage');
  let lockTimer = null;

  // แบบหน้าจอออกแบบไว้ที่ 1672×941 — ย่อ/ขยายทั้งหน้าให้พอดีจอ จอแคบ/แนวตั้งแสดงเฉพาะการ์ด
  const W = 1672, H = 941, CARD = { x: 870, y: 62, w: 608 };
  const wrap = document.getElementById('wrap');
  function fit() {
    wrap.style.height = '';
    const vw = wrap.clientWidth, vh = wrap.clientHeight;
    if (!vw || !vh) return;
    const narrow = vw / vh < 1.15 || vw < 720;
    stage.classList.toggle('narrow', narrow);
    let s, x, y;
    if (narrow) {
      const ch = form.offsetHeight, pad = 12;
      s = Math.min((vw - 2 * pad) / CARD.w, 1);
      x = (vw - CARD.w * s) / 2 - CARD.x * s;
      y = Math.max(pad, (vh - ch * s) / 2) - CARD.y * s;
      if (ch * s + 2 * pad > vh) wrap.style.height = `${Math.ceil(ch * s + 2 * pad)}px`;
    } else {
      s = Math.min(vw / W, vh / H);
      x = (vw - W * s) / 2;
      y = (vh - H * s) / 2;
    }
    stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    stage.classList.add('ready');
  }
  addEventListener('resize', fit);
  fit();
  if (document.fonts) document.fonts.ready.then(fit);

  pwToggle.addEventListener('click', () => {
    pw.type = pw.type === 'password' ? 'text' : 'password';
    pwToggle.classList.toggle('on', pw.type === 'text');
  });

  const showError = (msg, info = false) => {
    err.textContent = msg; err.hidden = !msg; err.classList.toggle('info', info);
    if (stage.classList.contains('narrow')) fit();
  };

  document.getElementById('forgot').addEventListener('click', (e) => {
    e.preventDefault();
    showError('ตั้งรหัสใหม่ด้วย NetworkPulse-setup.exe บนเครื่องที่รันโปรแกรม', true);
  });
  document.getElementById('wifi-btn').addEventListener('click', () => {
    showError('ยังไม่รองรับการเข้าสู่ระบบด้วย Wi-Fi ในเวอร์ชันนี้', true);
  });

  function lockFor(sec) {
    clearInterval(lockTimer);
    let left = sec;
    btn.disabled = true;
    const tick = () => {
      if (left <= 0) { clearInterval(lockTimer); btn.disabled = false; btn.textContent = 'เข้าสู่ระบบ'; showError(''); return; }
      btn.textContent = `รออีก ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      left--;
    };
    tick();
    lockTimer = setInterval(tick, 1000);
  }

  code.addEventListener('input', () => {
    code.value = code.value.replace(/\D/g, '').slice(0, 6);
    if (code.value.length === 6 && pw.value) form.requestSubmit();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    if (!pw.value) { showError('กรุณาใส่รหัสผ่าน'); pw.focus(); return; }
    if (!/^\d{6}$/.test(code.value)) { showError('รหัส TOTP ต้องเป็นตัวเลข 6 หลัก'); code.focus(); return; }
    btn.disabled = true;
    btn.textContent = 'กำลังตรวจสอบ…';
    showError('');
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw.value, code: code.value }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { location.replace('/'); return; }
      showError(d.error || 'เข้าสู่ระบบไม่สำเร็จ');
      code.value = '';
      if (r.status === 429 && d.retry_after) { lockFor(d.retry_after); return; }
      code.focus();
    } catch (_) {
      showError('ติดต่อเซิร์ฟเวอร์ไม่ได้');
    }
    btn.disabled = false;
    btn.textContent = 'เข้าสู่ระบบ';
  });

  fetch('/api/auth-status').then((r) => r.json()).then((d) => {
    if (d.logged_in || !d.auth_enabled) location.replace('/');
    else if (d.retry_after) lockFor(d.retry_after);
  }).catch(() => { });
})();
