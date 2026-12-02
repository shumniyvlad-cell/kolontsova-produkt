(() => {
  const html = document.documentElement;
  const qs = new URLSearchParams(location.search);

  // движение: системная настройка или ?motion=1 (запоминается)
  if (qs.get('motion') === '1') localStorage.setItem('motion', '1');
  if (qs.get('motion') === '0') localStorage.removeItem('motion');
  const motion = localStorage.getItem('motion') === '1' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (motion) html.classList.add('motion');
  if (qs.has('clean')) html.classList.add('clean');

  // названия
  const NAMES = {
    findir: {
      title: 'Финдиректор на два часа',
      lead: 'Два часа с финансовым директором, который смотрит и в цифры, и в голову собственника. Разберём, где у бизнеса деньги и что с ними сделать до 31 декабря, чтобы спокойно уйти на праздники.'
    },
    novost: {
      title: 'Хорошая и плохая новость',
      lead: 'Два часа с финансовым директором. Смотрю в цифры бизнеса и слушаю, как ты о них говоришь, а в конце честно называю две новости: что работает и что придётся менять. И план до 31 декабря.'
    },
    plus: {
      title: 'Год в плюс',
      lead: 'Два часа с финансовым директором, чтобы закрыть год в плюс. Разберём цифры бизнеса и решения за ними и составим план: что сделать до 31 декабря, чтобы в январь зайти спокойно.'
    }
  };
  const nbsp = (s) => s.replace(/(^|[\s(«])([а-яёА-ЯЁ]{1,2}|для|без|что|как|под|над|при|про|это)\s/g, '$1$2 ').replace(/\s(\d+)/g, ' $1').replace(/(\d+)\s/g, '$1 ');
  const seg = document.querySelectorAll('.seg [data-v]');
  function setName(v) {
    const n = NAMES[v] || NAMES.findir;
    document.querySelectorAll('[data-name]').forEach((el) => (el.textContent = n.title));
    document.querySelectorAll('[data-name-caps]').forEach((el) => (el.textContent = n.title.toUpperCase()));
    document.querySelectorAll('[data-lead]').forEach((el) => (el.textContent = nbsp(n.lead)));
    document.title = n.title + ': Екатерина Колонцова';
    seg.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    localStorage.setItem('kk-name', v);
  }
  seg.forEach((b) => b.addEventListener('click', () => setName(b.dataset.v)));
  document.querySelector('.seg').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const arr = [...seg]; const i = arr.indexOf(document.activeElement);
    const next = arr[(i + (e.key === 'ArrowRight' ? 1 : arr.length - 1)) % arr.length];
    next.focus(); setName(next.dataset.v);
  });
  setName(qs.get('v') || localStorage.getItem('kk-name') || 'findir');

  // дата, часы, дни до 31 декабря
  const pad = (n) => String(n).padStart(2, '0');
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
  let daysLeft = 0;
  function tick() {
    const d = new Date();
    const end = new Date(d.getFullYear(), 11, 31, 23, 59, 59);
    daysLeft = Math.max(0, Math.ceil((end - d) / 864e5));
    document.querySelectorAll('[data-today]').forEach((el) => (el.textContent = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`));
    document.querySelectorAll('[data-clock]').forEach((el) => (el.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`));
    document.querySelectorAll('[data-days]').forEach((el) => (el.textContent = `${daysLeft} ${plural(daysLeft, 'день', 'дня', 'дней')}`));
    document.querySelectorAll('[data-days-short]').forEach((el) => (el.textContent = `${daysLeft} дн.`));
  }
  tick(); setInterval(tick, 30000);

  // чек печатается
  const slot = document.querySelector('.slot');
  if (motion) requestAnimationFrame(() => setTimeout(() => slot.classList.add('printed'), 350));

  // вкладки
  const tabs = [...document.querySelectorAll('[role=tab]')];
  function select(t) {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); select(n);
    });
  });

  // калькулятор
  const form = document.getElementById('calcForm');
  const money = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽';
  const val = (name) => Number((form.elements[name].value || '').replace(/\D/g, '')) || 0;
  const out = (k, v) => (document.querySelector(`[data-out="${k}"]`).textContent = money(v));
  function calc() {
    const a = val('a'), b = val('b'), c = val('c'), m = a + b + c;
    out('a', a); out('b', b); out('c', c); out('m', m);
    out('dec', (m * daysLeft) / 30); out('year', m * 12);
  }
  form.addEventListener('input', (e) => {
    const el = e.target; const digits = el.value.replace(/\D/g, '').slice(0, 12);
    el.value = digits ? Number(digits).toLocaleString('ru-RU') : '';
    calc();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  calc();

  // листы: «Назад» на телефоне закрывает
  let openDlg = null;
  function open(id) {
    const d = document.getElementById(id); if (!d || d.open) return;
    d.showModal(); openDlg = d; history.pushState({ sheet: id }, '');
  }
  function close(fromPop) {
    if (!openDlg) return; const d = openDlg; openDlg = null; d.close();
    if (!fromPop && history.state && history.state.sheet) history.back();
  }
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => open(b.dataset.open)));
  document.querySelectorAll('.sheet').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) close(); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  });
  addEventListener('popstate', () => close(true));
})();
