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

  // ---------- ภาษา ----------
  const I18N = {
    th: {
      docTitle: 'Network Pulse เข้าสู่ระบบ', langLabel: 'เปลี่ยนภาษา',
      head1: 'เข้าใจเครือข่าย', head2: 'เชื่อมต่ออย่างชาญฉลาด',
      tagline: 'แพลตฟอร์มสำหรับวิเคราะห์ ตรวจสอบ และบริหารจัดการเครือข่ายของคุณแบบเรียลไทม์',
      f1t: 'วิเคราะห์เรียลไทม์', f1d: 'ติดตามสถานะเครือข่ายแบบทันที',
      f2t: 'ปลอดภัย มั่นใจ', f2d: 'เข้ารหัสข้อมูล และรองรับ 2FA',
      f3t: 'ข้อมูลเชิงลึก', f3d: 'รายงานและกราฟที่เข้าใจง่าย',
      title: 'เข้าสู่ระบบ', hint: 'ใส่รหัสผ่าน และรหัส 6 หลักจากแอป Authenticator',
      pwLabel: 'รหัสผ่าน', pwPh: 'กรอกรหัสผ่านของคุณ', pwToggle: 'แสดง/ซ่อนรหัสผ่าน', otpLabel: 'รหัส 6 หลัก (TOTP)',
      remember: 'จดจำฉัน', forgot: 'ลืมรหัสผ่าน?', submit: 'เข้าสู่ระบบ', or: 'หรือ',
      wifi: 'เข้าสู่ระบบด้วย Wi-Fi ที่เชื่อถือได้', foot: 'การเชื่อมต่อของคุณปลอดภัยด้วยการเข้ารหัสระดับสูง',
      forgotMsg: 'ตั้งรหัสใหม่ด้วย NetworkPulse-setup.exe บนเครื่องที่รันโปรแกรม',
      wifiMsg: 'ยังไม่รองรับการเข้าสู่ระบบด้วย Wi-Fi ในเวอร์ชันนี้',
      needPw: 'กรุณาใส่รหัสผ่าน', needCode: 'รหัส TOTP ต้องเป็นตัวเลข 6 หลัก', checking: 'กำลังตรวจสอบ…',
      wait: 'รออีก', fail: 'เข้าสู่ระบบไม่สำเร็จ', noServer: 'ติดต่อเซิร์ฟเวอร์ไม่ได้',
    },
    en: {
      docTitle: 'Network Pulse Sign in', langLabel: 'Change language',
      head1: 'Understand your network', head2: 'Connect intelligently',
      tagline: 'A platform to analyze, monitor and manage your network in real time',
      f1t: 'Real-time analytics', f1d: 'Track your network status instantly',
      f2t: 'Safe and secure', f2d: 'Encrypted data with 2FA support',
      f3t: 'Deep insights', f3d: 'Reports and charts that are easy to read',
      title: 'Sign in', hint: 'Enter your password and the 6-digit code from your authenticator',
      pwLabel: 'Password', pwPh: 'Enter your password', pwToggle: 'Show/hide password', otpLabel: '6-digit code (TOTP)',
      remember: 'Remember me', forgot: 'Forgot password?', submit: 'Sign in', or: 'or',
      wifi: 'Sign in with trusted Wi-Fi', foot: 'Your connection is protected by strong encryption',
      forgotMsg: 'Reset it with NetworkPulse-setup.exe on the computer running the app',
      wifiMsg: 'Trusted Wi-Fi sign-in isn’t available in this version',
      needPw: 'Please enter your password', needCode: 'The TOTP code must be 6 digits', checking: 'Checking…',
      wait: 'Wait', fail: 'Sign-in failed', noServer: 'Can’t reach the server',
      e401: 'Incorrect password or 6-digit code', e429: 'Too many attempts. Please wait and try again.',
    },
  };
  let lang = localStorage.getItem('np-lang') === 'en' ? 'en' : 'th';
  const t = (k) => I18N[lang][k] ?? I18N.th[k];
  const langBtn = document.getElementById('lang-btn');
  const langMenu = document.getElementById('lang-menu');

  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    langMenu.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    if (!lockTimer) btn.textContent = t('submit');
    err.hidden = true;
    fit();
  }
  const openMenu = (open) => { langMenu.hidden = !open; langBtn.setAttribute('aria-expanded', String(open)); };
  langBtn.addEventListener('click', (e) => { e.stopPropagation(); openMenu(langMenu.hidden); });
  langMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b) return;
    lang = b.dataset.lang;
    localStorage.setItem('np-lang', lang);
    openMenu(false);
    applyLang();
    langBtn.focus();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#lang')) openMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !langMenu.hidden) { openMenu(false); langBtn.focus(); } });

  // ---------- จัดวาง ----------
  // แบบออกแบบไว้ที่ 1672×941  ที่ซูม 100% ย่อ/ขยายทั้งหน้าให้พอดีจอ (ใช้ CSS zoom กับ #wrap)
  // ส่วนซูมของเบราว์เซอร์ยังใช้ได้: คำนวณขนาดจอ "ตอน 100%" แล้วคูณซูมของเบราว์เซอร์กลับเข้าไป
  // พื้นหลังยืดเต็มจอ เนื้อหาอยู่กลาง  จอแนวตั้ง/เล็ก หรือซูมมากจนที่ไม่พอ → แสดงเฉพาะการ์ด
  const W = 1672, H = 941, SPLIT_MIN = 1440, CARD = { x: 870, y: 62, w: 608, r: 194 };
  const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  const wrap = document.getElementById('wrap');

  // ซูมของเบราว์เซอร์ (Chromium): outerWidth เป็นหน่วยจอ ไม่ขึ้นกับซูม แต่ innerWidth หดตามซูม
  // ตรวจซ้ำด้วยความสูง (แถบเครื่องมือต้องสูง 0–250px) กันกรณีมีแถบด้านข้างเปิดอยู่แล้วเดาผิด
  function browserZoom() {
    if (!outerWidth || !innerWidth || !outerHeight) return 1;
    const r = outerWidth / innerWidth;
    let best = 1, err = Infinity;
    for (const z of ZOOMS) {
      const chrome = outerHeight - innerHeight * z;
      const e = Math.abs(r - z) / z;
      if (e < 0.04 && chrome >= -2 && chrome <= 250 && e < err) { best = z; err = e; }
    }
    return best;
  }

  function fit(again = false) {
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    if (!vw || !vh) return;
    const z = browserZoom();
    const bw = vw * z, bh = vh * z;                           // ขนาดจอเมื่อซูม 100%
    let s = Math.min(bw / W, bh / H);                          // สเกลที่ทำให้แบบพอดีจอตอน 100%
    let narrow = bw < 900 || bw / bh < 1.15 || vw / s < SPLIT_MIN;
    const st = wrap.style;
    wrap.classList.toggle('narrow', narrow);
    st.zoom = '1';
    const ch = form.getBoundingClientRect().height, pad = 12;  // ความสูงการ์ด (หน่วยแบบ)
    if (narrow) s = Math.min(1, (bw - 2 * pad) / CARD.w, (bh - 2 * pad) / ch);
    st.zoom = String(s);
    const lw = vw / s, lh = vh / s;                            // ขนาดจอในหน่วยแบบ
    if (narrow) {
      const top = Math.max(pad, (lh - ch) / 2);
      stage.style.transform = `translate(${(lw - CARD.w) / 2 - CARD.x}px, ${top - CARD.y}px)`;
      st.setProperty('--dl', '0px'); st.setProperty('--dr', '0px'); st.setProperty('--dy', '0px');
      st.height = `${Math.max(lh, top + ch + pad)}px`;
    } else {
      const extra = (lw - W) / 2;
      const dl = Math.max(extra, -50);                         // ข้อความฝั่งซ้าย: กลางจอ แต่ไม่ชิดขอบเกินไป
      const dr = lw - Math.max(extra + CARD.r, 40) - CARD.w - CARD.x; // การ์ด: เว้นขอบขวาอย่างน้อย 40
      const dy = Math.max((lh - H) / 2, -50);                  // จอเตี้ย: ตัดช่องว่างบน/ล่างได้ถึง 50 ก่อนจะเลื่อน
      stage.style.transform = '';
      st.setProperty('--dl', `${dl}px`); st.setProperty('--dr', `${dr}px`); st.setProperty('--dy', `${dy}px`);
      st.setProperty('--cl', `${CARD.x + dr}px`);
      st.height = `${Math.max(lh, H + 2 * dy, dy + CARD.y + ch + 12)}px`;
    }
    wrap.classList.add('ready');
    // แถบเลื่อนแนวตั้งเพิ่งโผล่/หาย ทำให้ความกว้างเปลี่ยน — จัดใหม่อีกรอบ
    if (!again && document.documentElement.clientWidth !== vw) fit(true);
  }
  addEventListener('resize', () => fit());
  if (document.fonts) document.fonts.ready.then(() => fit());

  // ---------- อนิเมชั่น ----------
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...form.children].forEach((el, k) => { el.classList.add('ci'); el.style.setProperty('--k', k); });
  if (!calm) {
    // อนุภาคลอยขึ้นช้าๆ ทั่วจอ
    const box = document.getElementById('particles');
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let k = 0; k < 42; k++) {
      const p = document.createElement('i');
      const size = rnd(1, 3.2);
      p.style.cssText = `left:${rnd(0, 100)}%;top:${rnd(8, 104)}%;width:${size}px;height:${size}px;` +
        `--d:${rnd(12, 26)}s;--dl2:-${rnd(0, 26)}s;--dx:${rnd(-40, 40)}px;--o:${rnd(.25, .8)}`;
      box.appendChild(p);
    }
    // พารัลแลกซ์ + สปอตไลต์บนการ์ดตามเมาส์ (เฉพาะเมาส์จริง)
    if (matchMedia('(pointer: fine)').matches) {
      let raf = 0, ev = null;
      addEventListener('pointermove', (e) => {
        ev = e;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          wrap.classList.add('parallax');
          wrap.style.setProperty('--px', (ev.clientX / innerWidth * 2 - 1).toFixed(3));
          wrap.style.setProperty('--py', (ev.clientY / innerHeight * 2 - 1).toFixed(3));
          const r = form.getBoundingClientRect();
          form.style.setProperty('--mx', `${((ev.clientX - r.left) / r.width * 100).toFixed(1)}%`);
          form.style.setProperty('--my', `${((ev.clientY - r.top) / r.height * 100).toFixed(1)}%`);
        });
      }, { passive: true });
    }
  }
  function shake() {
    if (calm || !form.classList.contains('live')) return;
    form.classList.remove('shake');
    void form.offsetWidth;          // เริ่มอนิเมชั่นใหม่
    form.classList.add('shake');
  }
  form.addEventListener('animationend', (e) => {
    if (e.target !== form) return;
    if (e.animationName === 'cardIn') form.classList.replace('in', 'live');   // เข้าฉากเสร็จ → เรืองแสงเป็นจังหวะ
    if (e.animationName === 'shake') form.classList.remove('shake');
  });
  if (calm) form.classList.replace('in', 'live');

  pwToggle.addEventListener('click', () => {
    pw.type = pw.type === 'password' ? 'text' : 'password';
    pwToggle.classList.toggle('on', pw.type === 'text');
  });

  const showError = (msg, info = false) => {
    err.textContent = msg; err.hidden = !msg; err.classList.toggle('info', info);
    fit();
  };

  document.getElementById('forgot').addEventListener('click', (e) => {
    e.preventDefault();
    showError(t('forgotMsg'), true);
  });
  document.getElementById('wifi-btn').addEventListener('click', () => {
    showError(t('wifiMsg'), true);
  });

  function lockFor(sec) {
    clearInterval(lockTimer);
    let left = sec;
    btn.disabled = true;
    const tick = () => {
      if (left <= 0) { clearInterval(lockTimer); lockTimer = null; btn.disabled = false; btn.textContent = t('submit'); showError(''); return; }
      btn.textContent = `${t('wait')} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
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
    if (!pw.value) { showError(t('needPw')); shake(); pw.focus(); return; }
    if (!/^\d{6}$/.test(code.value)) { showError(t('needCode')); shake(); code.focus(); return; }
    btn.disabled = true;
    btn.classList.add('loading');
    btn.textContent = t('checking');
    showError('');
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw.value, code: code.value }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        wrap.classList.add('leaving');
        setTimeout(() => location.replace('/'), calm ? 0 : 420);
        return;
      }
      showError(lang === 'th' ? (d.error || t('fail')) : (I18N.en[`e${r.status}`] || t('fail')));
      code.value = '';
      btn.classList.remove('loading');
      shake();
      if (r.status === 429 && d.retry_after) { lockFor(d.retry_after); return; }
      code.focus();
    } catch (_) {
      showError(t('noServer'));
      shake();
    }
    btn.classList.remove('loading');
    btn.disabled = false;
    btn.textContent = t('submit');
  });

  applyLang();

  fetch('/api/auth-status').then((r) => r.json()).then((d) => {
    if (d.logged_in || !d.auth_enabled) location.replace('/');
    else if (d.retry_after) lockFor(d.retry_after);
  }).catch(() => { });
})();
