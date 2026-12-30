document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const icons = document.querySelectorAll('.icon');
  const windows = document.querySelectorAll('.window');
  const narrow = matchMedia('(max-width: 700px)');
  const coarse = matchMedia('(pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let highestZIndex = 100;
  let kallax = null;
  let reversi = null;

  const apps = {
    identity: 'bio-window',
    bsides: 'projects-window',
    research: 'research-window',
    lorenz: 'lorenz-window',
    network: 'socials-window',
    terminal: 'terminal-window',
    trash: 'trash-window',
    dice: 'dice-window',
    kallax: 'kallax-window',
    reversi: 'reversi-window',
  };

  const defaults = {
    'bio-window': [60, 40],
    'projects-window': [140, 420],
    'socials-window': [440, 100],
  };

  function placeDefaults() {
    if (narrow.matches) return;
    Object.entries(defaults).forEach(([id, [top, left]]) => {
      const w = $(id);
      w.style.top = `${top}px`;
      w.style.left = `${left}px`;
    });
  }

  placeDefaults();
  ['bio-window', 'projects-window', 'socials-window'].forEach(id => bringToFront($(id)));

  // ---------- Boot screen ----------
  const currentYear = new Date().getFullYear();
  const level = currentYear - 1987;
  const boot = $('boot');
  const bootLog = $('boot-log');
  const bootLines = [
    `ZAPATA BIOS v1.3  (c) 1987-${currentYear} Zapata Corp.`,
    `CPU: 1x Human/Nerd, Lvl. ${level} ............ OK`,
    'Memory test: 640K should be enough ..... OK',
    'Checking node_modules .................. 0 bytes (nice)',
    'Detecting drives: /dev/docs /dev/boardgames /dev/research',
    'Mounting /dev/boardgames ............... WARNING: shelf at 98% capacity',
    'Checking BGG shelf of shame ............ ERROR: integer overflow',
    'Checking Catan dice fairness ........... suspicious, proceeding anyway',
    'Loading identity.exe ................... OK',
    'Loading b-sides.log .................... OK',
    'Mounting research.pdf (read-only) ...... OK',
    'Integrating Lorenz system (rho=28) ..... chaotic, as expected',
    'Calibrating passive voice detector ..... 3 offenses found (fixed)',
    'Verifying Oxford comma ................. enabled, enforced, and non-negotiable',
    'Warming up DaVinci Resolve ............. fans at 4000 RPM',
    'Syncing Bell & Bar (offline-only) ...... skipping cloud, lifting heavy',
    'Locale: es_MX running on de_DE ......... craving tacos',
    'Syncing with Deutsche Bahn API ......... delayed (+47 min)',
    'Starting ZapataOS ...................... READY',
  ];
  let bootTimer = null;
  let bootDone = false;
  let bootIndex = 0;

  function showBootPrompt() {
    bootDone = true;
    const prompt = document.createElement('span');
    prompt.className = 'boot-prompt';
    prompt.textContent = '\nPress any key or click to continue ';
    const cursor = document.createElement('span');
    cursor.className = 'boot-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.textContent = '_';
    prompt.append(cursor);
    bootLog.append(prompt);
    boot.scrollTop = boot.scrollHeight;
  }

  function finishBoot() {
    clearTimeout(bootTimer);
    boot.hidden = true;
    sessionStorage.setItem('zos-booted', '1');
    document.removeEventListener('keydown', onBootKey);
    boot.removeEventListener('click', onBootClick);
  }

  function advanceBoot() {
    if (!bootDone) {
      clearTimeout(bootTimer);
      while (bootIndex < bootLines.length) {
        bootLog.append(bootLines[bootIndex++] + '\n');
      }
      showBootPrompt();
      return;
    }
    finishBoot();
  }

  function onBootKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    e.preventDefault();
    advanceBoot();
  }

  function onBootClick() {
    advanceBoot();
  }

  function runBoot() {
    if (reduced.matches) return;
    clearTimeout(bootTimer);
    bootLog.textContent = '';
    bootDone = false;
    bootIndex = 0;
    boot.hidden = false;
    const next = () => {
      if (bootIndex < bootLines.length) {
        bootLog.append(bootLines[bootIndex++] + '\n');
        boot.scrollTop = boot.scrollHeight;
        bootTimer = setTimeout(next, 180 + Math.random() * 140);
      } else {
        showBootPrompt();
      }
    };
    next();
    document.addEventListener('keydown', onBootKey);
    boot.addEventListener('click', onBootClick);
  }

  if (!sessionStorage.getItem('zos-booted')) runBoot();

  // ---------- Menus ----------
  const menuItems = document.querySelectorAll('.menubar-item');
  menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = item.classList.contains('open');
      menuItems.forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
  document.addEventListener('click', () => menuItems.forEach(i => i.classList.remove('open')));

  // ---------- Modal ----------
  const modal = $('system-modal');
  const modalText = $('modal-text');
  const modalBtn = $('modal-ok');

  function showModal(text) {
    modalText.innerText = text;
    modal.style.display = 'flex';
    modalBtn.focus();
  }
  const hideModal = () => { modal.style.display = 'none'; };
  modalBtn.addEventListener('click', hideModal);

  $('about-os').addEventListener('click', () => {
    showModal('ZapataOS 1.1.0\n[Strange Attractor Edition]\n\nApps: identity, b-sides, research, lorenz, network, terminal\nUptime: since 1987\nStatus: STABLE (mostly)');
  });

  $('reboot-os').addEventListener('click', () => {
    sessionStorage.removeItem('zos-booted');
    if (kallax) kallax.pause();
    if (reversi) reversi.onClose();
    windows.forEach(w => { w.classList.remove('shaded'); });
    placeDefaults();
    runBoot();
  });

  $('tidy-up').addEventListener('click', () => {
    windows.forEach(w => w.classList.remove('shaded'));
    placeDefaults();
    let offset = 0;
    windows.forEach(w => {
      if (w.style.display === 'none' || defaults[w.id] || narrow.matches) return;
      const maxTop = Math.max(28, window.innerHeight - w.offsetHeight - 12);
      const maxLeft = Math.max(8, window.innerWidth - w.offsetWidth - 8);
      w.style.top = `${Math.min(90 + offset, maxTop)}px`;
      w.style.left = `${Math.min(520 + offset, maxLeft)}px`;
      offset += 28;
    });
  });

  $('system-clock').addEventListener('click', () => {
    showModal(new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
  });

  // ---------- Leaving ----------
  const exitAction = () => { window.location.href = '../index.html'; };
  $('exit-os').addEventListener('click', exitAction);
  const returnIcon = $('return-icon');
  returnIcon.addEventListener('dblclick', exitAction);
  returnIcon.addEventListener('click', () => { if (coarse.matches) exitAction(); });
  returnIcon.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); exitAction(); }
  });

  // ---------- Opening apps ----------
  function openWindow(id) {
    const win = $(id);
    if (!win) return;
    win.style.display = 'flex';
    win.classList.remove('shaded');
    bringToFront(win);
    if (narrow.matches) win.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (id === 'terminal-window') terminalInput.focus();
    if (id === 'lorenz-window') lorenz.start();
    if (id === 'kallax-window' && kallax) kallax.onOpen();
    if (id === 'reversi-window' && reversi) reversi.onOpen();
  }

  document.querySelectorAll('[data-open]').forEach(el => {
    el.addEventListener('click', () => openWindow(apps[el.dataset.open]));
  });

  icons.forEach(icon => {
    icon.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      icons.forEach(i => i.classList.remove('selected'));
      icon.classList.add('selected');
    });
    const id = icon.dataset.window;
    if (!id) return;
    icon.addEventListener('dblclick', (e) => { e.stopPropagation(); openWindow(id); });
    icon.addEventListener('click', () => { if (coarse.matches) openWindow(id); });
    icon.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openWindow(id); }
    });
  });

  $('desktop').addEventListener('mousedown', (e) => {
    if (e.target.id === 'desktop') icons.forEach(i => i.classList.remove('selected'));
  });

  // ---------- Windows ----------
  function closeWindow(win) {
    win.style.display = 'none';
    win.classList.remove('active');
    if (win.id === 'lorenz-window') lorenz.stop();
    if (win.id === 'kallax-window' && kallax) kallax.pause();
    if (win.id === 'reversi-window' && reversi) reversi.onClose();
  }

  windows.forEach(win => {
    win.addEventListener('mousedown', () => bringToFront(win));

    win.querySelector('.close-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      closeWindow(win);
    });

    // Yellow button or double-click on the title bar rolls the window up, like Mac OS window shades.
    const shade = () => {
      win.classList.toggle('shaded');
      if (win.id === 'kallax-window' && win.classList.contains('shaded') && kallax) kallax.pause();
      if (win.id === 'reversi-window' && reversi) {
        if (win.classList.contains('shaded')) reversi.onClose();
        else reversi.onOpen();
      }
    };
    win.querySelector('.min-btn').addEventListener('click', (e) => { e.stopPropagation(); shade(); });

    const titleBar = win.querySelector('.title-bar');
    titleBar.addEventListener('dblclick', (e) => {
      if (!e.target.classList.contains('title-bar-btn')) shade();
    });

    // Drag by the title bar (mouse, pen or touch). Phones get stacked windows instead.
    let offsetX = 0;
    let offsetY = 0;
    titleBar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.classList.contains('title-bar-btn') || narrow.matches) return;
      const rect = win.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      bringToFront(win);
      titleBar.setPointerCapture(e.pointerId);
    });
    titleBar.addEventListener('pointermove', (e) => {
      if (!titleBar.hasPointerCapture(e.pointerId)) return;
      const maxLeft = Math.max(0, window.innerWidth - win.offsetWidth);
      const maxTop = Math.max(24, window.innerHeight - 28);
      win.style.left = `${Math.min(Math.max(0, e.clientX - offsetX), maxLeft)}px`;
      win.style.top = `${Math.min(Math.max(24, e.clientY - offsetY), maxTop)}px`;
    });
  });

  function bringToFront(win) {
    highestZIndex++;
    win.style.zIndex = highestZIndex;
    if (win.classList.contains('active')) return;
    windows.forEach(w => w.classList.remove('active'));
    win.classList.add('active');
    if (kallax && win.id !== 'kallax-window') kallax.pause();
    if (win.id !== 'terminal-window' && document.activeElement?.id === 'terminal-input') {
      document.activeElement.blur();
    }
  }

  // Esc closes the modal, otherwise the active window.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !boot.hidden) return;
    if (modal.style.display === 'flex') return hideModal();
    const active = document.querySelector('.window.active');
    if (active && active.style.display !== 'none') closeWindow(active);
  });

  // ---------- Dice ----------
  function roll(n = 2, sides = 6) {
    const dice = Array.from({ length: n }, () => Math.floor(Math.random() * sides) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  // ---------- Dice.app ----------
  const diceTray = $('dice-tray');
  const diceMsg = $('dice-msg');
  const faces = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const catanSums = Array(13).fill(0);
  let lastRoll = '2d6';

  const catanLines = {
    7: 'The robber moves. Sorry about your wheat.',
    2: 'Snake eyes. Nobody built on the 2.',
    12: 'Boxcars. Someone on the 12 is very smug.',
    6: 'A 6. Good for whoever has the red number.',
    8: 'An 8. The other red number pays out.',
  };

  function rollDice(spec) {
    const m = /^(\d{1,2})d(\d{1,3})$/.exec(spec);
    if (!m) return;
    lastRoll = spec;
    const n = +m[1], sides = +m[2];
    const { dice, total } = roll(n, sides);

    diceTray.replaceChildren(...dice.map(v => {
      const d = document.createElement('span');
      d.className = sides === 6 ? 'die d6' : 'die';
      d.textContent = sides === 6 ? faces[v] : v;
      d.title = String(v);
      if (!reduced.matches) d.animate(
        [{ transform: 'rotate(-25deg) scale(0.6)', opacity: 0 }, { transform: 'rotate(8deg) scale(1.08)' }, { transform: 'none', opacity: 1 }],
        { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      return d;
    }), Object.assign(document.createElement('span'), { className: 'dice-total', textContent: n > 1 ? `= ${total}` : '' }));

    diceMsg.className = 'dice-msg';
    diceMsg.textContent = '';
    if (spec === '2d6') {
      diceMsg.textContent = catanLines[total] ?? '';
      if (total === 7) diceMsg.classList.add('robber');
      catanSums[total]++;
      renderHist();
    } else if (spec === '1d20') {
      diceMsg.textContent = total === 20 ? 'Natural 20.' : total === 1 ? 'Natural 1. Ouch.' : '';
    }
  }

  function renderHist() {
    const count = catanSums.reduce((a, b) => a + b, 0);
    const max = Math.max(...catanSums);
    $('dice-stats').hidden = false;
    $('dice-count').textContent = count;
    $('dice-hist').replaceChildren(...catanSums.slice(2).map((c, i) => {
      const col = document.createElement('div');
      col.className = 'bar' + (i + 2 === 7 ? ' seven' : '');
      col.innerHTML = `<span style="height:${max ? (c / max) * 100 : 0}%"></span><b>${i + 2}</b>`;
      col.title = `${i + 2}: ${c}`;
      return col;
    }));
  }

  document.querySelectorAll('[data-roll]').forEach(b => b.addEventListener('click', () => rollDice(b.dataset.roll)));

  $('dice-window').addEventListener('keydown', (e) => {
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); rollDice(lastRoll); }
  });
  document.addEventListener('keydown', (e) => {
    const win = $('dice-window');
    if (e.key === ' ' && win.classList.contains('active') && win.style.display !== 'none'
      && e.target === document.body) { e.preventDefault(); rollDice(lastRoll); }
  });

  // ---------- Desktop pattern (remembered) ----------
  function setPattern(name) {
    document.body.classList.forEach(c => { if (c.startsWith('pattern-')) document.body.classList.remove(c); });
    document.body.classList.add(`pattern-${name}`);
    localStorage.setItem('zos-pattern', name);
  }
  setPattern(localStorage.getItem('zos-pattern') || 'dither');
  document.querySelectorAll('.pattern-ctrl').forEach(ctrl => {
    ctrl.addEventListener('click', () => setPattern(ctrl.dataset.pattern));
  });

  // ---------- Trash ----------
  $('empty-trash').addEventListener('click', () => {
    const list = $('trash-list');
    if (!list.children.length) return showModal("Trash is empty. You're a very organized user.");
    list.replaceChildren();
    // SVG elements have no .hidden property, so set the attribute (styled by .fa[hidden])
    $('trash-icon').querySelectorAll('.fa').forEach(icon => icon.toggleAttribute('hidden', icon.dataset.state === 'full'));
    showModal('5 items deleted.\nThe glassmorphism era is officially over.');
  });

  // ---------- Clock ----------
  function updateClock() {
    $('system-clock').innerText = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  setInterval(updateClock, 1000);
  updateClock();

  // ---------- Terminal ----------
  const terminalInput = $('terminal-input');
  const terminalOutput = $('terminal-output');
  const history = [];
  let historyIndex = 0;

  const files = {
    'readme.txt': 'Welcome to ZapataOS. Nothing here is real except the links.',
    'hidden-secrets.txt': "1. The best documentation is the one people actually read.\n2. Catan's robber is always on my wheat.\n3. Docs-as-code, always.",
    'research.pdf': 'Binary file. Try: open research',
  };

  const commands = {
    help: () => [
      'help              this list',
      'whoami            who is this',
      'ls / cat <file>   look around',
      'open <app>        ' + Object.keys(apps).join(', '),
      'projects          side projects',
      'papers            publications',
      'docs              Chrome docs author page',
      'contact           email',
      'roll [NdM]        roll dice, e.g. roll 3d6',
      'lorenz [rho]      open Lorenz.app, optionally with rho',
      'catan             roll 2d6 in Dice.app',
      'pattern <name>    dither, grid, slate, terminal',
      'date, clear, reboot, exit',
    ].join('\n'),
    whoami: () => `José Luis Zapata | Technical writer at Google, Munich | Lvl. ${level} Human/Nerd`,
    ls: () => Object.keys(files).join('  ') + '  identity.exe  b-sides.log  network.sh',
    cat: (arg) => files[arg] ?? (arg ? `cat: ${arg}: No such file` : 'usage: cat <file>'),
    open: (arg) => {
      if (!apps[arg]) return `open: unknown app '${arg ?? ''}'. Try: ${Object.keys(apps).join(', ')}`;
      openWindow(apps[arg]);
      return `Opening ${arg}...`;
    },
    projects: () => 'el Meeple (elmeeple.com), MTTN AutoSubs, MTTN PaperCraft Studio, Shelf Shuffler, Board Game Challenge Tracker, Bell & Bar, technicalwriting.link, BufferBuffer, La Matatena. Run: open bsides',
    papers: () => '2020  Synchronization in Time-Varying and Evolving Complex Networks. Mathematics 8(11).\n2013  Synchronization of Complex Networks with Negative Couplings. PHYSCON 2013.\nRun: open research',
    docs: () => 'developer.chrome.com/authors/zapata',
    contact: () => 'joseluis@zapata131.com',
    roll: (arg = '2d6') => {
      const m = /^(\d{1,2})d(\d{1,3})$/.exec(arg);
      if (!m) return 'usage: roll NdM, e.g. roll 2d6';
      const { dice, total } = roll(+m[1], +m[2]);
      return `[${dice.join(', ')}] = ${total}`;
    },
    lorenz: (arg) => {
      openWindow(apps.lorenz);
      if (arg !== undefined && !Number.isNaN(+arg)) lorenz.setRho(+arg);
      return `Lorenz.app running with rho = ${lorenz.rho}`;
    },
    pattern: (arg) => {
      if (!['dither', 'grid', 'slate', 'terminal'].includes(arg)) return 'usage: pattern dither|grid|slate|terminal';
      setPattern(arg);
      return `Desktop pattern: ${arg}`;
    },
    date: () => new Date().toString(),
    hack: () => 'Bypassing firewalls... Accessing mainframe... [ACCESS DENIED]\nNice try.',
    sudo: () => 'Zapata is not in the sudoers file. This incident will be reported.',
    catan: () => { openWindow(apps.dice); rollDice('2d6'); return `Rolled 2d6 in Dice.app: ${diceTray.textContent.trim()}`; },
    kallax: () => { openWindow(apps.kallax); return 'Opening Kallax.app. Shelf is at 98%.'; },
    play: () => { openWindow(apps.kallax); return 'Opening Kallax.app. Shelf is at 98%.'; },
    reversi: () => { openWindow(apps.reversi); return 'Opening Reversi.app. Cyan moves first.'; },
    matatena: () => 'Board game reviews in Spanish: la-matatena.com',
    reboot: () => { setTimeout(() => $('reboot-os').click(), 300); return 'Rebooting...'; },
    exit: () => { setTimeout(exitAction, 300); return 'Bye.'; },
  };

  function print(text, cls) {
    const p = document.createElement('p');
    p.innerText = text;
    if (cls) p.className = cls;
    terminalOutput.insertBefore(p, terminalInput.parentElement);
  }

  terminalInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (!history.length) return;
      historyIndex = Math.max(0, Math.min(history.length, historyIndex + (e.key === 'ArrowUp' ? -1 : 1)));
      terminalInput.value = history[historyIndex] ?? '';
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const [cmd, arg] = terminalInput.value.toLowerCase().split(/\s+/);
      const pool = arg !== undefined
        ? (cmd === 'open' ? Object.keys(apps) : cmd === 'cat' ? Object.keys(files) : [])
        : Object.keys(commands);
      const word = arg !== undefined ? arg : cmd;
      const hits = pool.filter(w => w.startsWith(word));
      if (hits.length === 1) terminalInput.value = arg !== undefined ? `${cmd} ${hits[0]}` : `${hits[0]} `;
      else if (hits.length > 1) print(hits.join('  '));
      return;
    }

    if (e.key !== 'Enter') return;
    const raw = terminalInput.value.trim();
    terminalInput.value = '';
    print(`z:\\> ${raw}`, 'echo');
    if (!raw) return;
    history.push(raw);
    historyIndex = history.length;

    const [cmd, ...rest] = raw.toLowerCase().split(/\s+/);
    if (cmd === 'clear') {
      terminalOutput.querySelectorAll('p').forEach(p => p.remove());
      return;
    }
    const fn = commands[cmd];
    print(fn ? fn(rest[0]) : `'${cmd}' is not recognized as an internal command. Type 'help'.`);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  });

  terminalOutput.addEventListener('click', () => {
    if (!window.getSelection().toString()) terminalInput.focus();
  });

  // ---------- Lorenz.app ----------
  const lorenz = (() => {
    const canvas = $('lorenz-canvas');
    const ctx = canvas.getContext('2d');
    const rhoInput = $('rho');
    const rhoOut = $('rho-out');
    const status = $('lorenz-status');
    let pts = [], yaw = -0.7, pitch = -0.3, head = 0, raf = 0, drag = null, size = 0, dpr = 1;
    const api = { rho: 28 };

    function integrate(rho) {
      pts = [];
      let x = 1, y = 1, z = 1;
      const h = 0.006, f = (x, y, z) => [10 * (y - x), x * (rho - z) - y, x * y - (8 / 3) * z];
      for (let i = 0; i < 12500; i++) {
        const k1 = f(x, y, z);
        const k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1], z + h / 2 * k1[2]);
        const k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1], z + h / 2 * k2[2]);
        const k4 = f(x + h * k3[0], y + h * k3[1], z + h * k3[2]);
        x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        z += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
        if (i % 3 === 0) pts.push([x, y, z - 25]);
      }
      head = 0;
    }

    function setRho(rho) {
      rho = Math.max(0, Math.min(60, rho));
      api.rho = rho;
      rhoInput.value = rho;
      rhoOut.textContent = rho.toFixed(1);
      status.textContent = rho < 1 ? 'Everything falls to the origin.'
        : rho < 13.93 ? 'Settles to one of two fixed points.'
          : rho < 24.74 ? 'Loops for a while, then settles. Transient chaos.'
            : 'Chaos. Two wings, never the same loop twice.';
      integrate(rho);
    }

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      size = canvas.clientWidth;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    }

    function project(p, s, w, h) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const X = p[0] * cy - p[1] * sy;
      const D = p[0] * sy + p[1] * cy;
      const Y = p[2] * cp - D * sp;
      return [w / 2 + X * s, h / 2 - Y * s];
    }

    function frame() {
      raf = requestAnimationFrame(frame);
      if (!drag && !reduced.matches) yaw += 0.004;
      head = (head + 4) % pts.length;
      const w = canvas.clientWidth, h = canvas.clientHeight, s = Math.min(w, h) / 62;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#1e1f29';
      ctx.fillRect(0, 0, w, h);
      ctx.lineJoin = 'round';

      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#bd93f9';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      pts.forEach((p, i) => { const [u, v] = project(p, s, w, h); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); });
      ctx.stroke();

      ctx.strokeStyle = '#ff79c6';
      ctx.lineWidth = 1.4;
      const tail = 160;
      for (let i = tail; i > 0; i -= 10) {
        ctx.globalAlpha = 1 - i / tail;
        ctx.beginPath();
        for (let j = Math.max(0, i - 11); j <= i; j++) {
          const [u, v] = project(pts[(head - j + pts.length) % pts.length], s, w, h);
          j === Math.max(0, i - 11) ? ctx.moveTo(u, v) : ctx.lineTo(u, v);
        }
        ctx.stroke();
      }
      const [hu, hv] = project(pts[head], s, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff79c6';
      ctx.beginPath();
      ctx.arc(hu, hv, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    canvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, yaw, pitch };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      yaw = drag.yaw + (e.clientX - drag.x) * 0.015;
      pitch = Math.max(-1.4, Math.min(1.4, drag.pitch + (e.clientY - drag.y) * 0.015));
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    rhoInput.addEventListener('input', () => setRho(+rhoInput.value));
    addEventListener('resize', resize);

    setRho(28);
    api.setRho = setRho;
    api.start = () => { resize(); if (!raf) frame(); };
    api.stop = () => { cancelAnimationFrame(raf); raf = 0; };
    return api;
  })();

  // ---------- Kallax.app ----------
  kallax = (() => {
    const win = $('kallax-window');
    const board = $('kallax-board');
    const bctx = board.getContext('2d');
    const holdCanvas = $('kallax-hold');
    const hctx = holdCanvas.getContext('2d');
    const nextCanvas = $('kallax-next');
    const nctx = nextCanvas.getContext('2d');
    const overlay = $('kallax-overlay');
    const ovTitle = $('kallax-ov-title');
    const ovSub = $('kallax-ov-sub');
    const ovMeta = $('kallax-ov-meta');
    const startBtn = $('kallax-start');
    const ovRestartBtn = $('kallax-ov-restart');
    const pauseBtn = $('kallax-pause');
    const restartBtn = $('kallax-restart');
    const muteBtn = $('kallax-mute');
    const scoreEl = $('kallax-score');
    const bestEl = $('kallax-best');
    const linesEl = $('kallax-lines');
    const levelEl = $('kallax-level');
    const pad = $('kallax-pad');

    const COLS = 10;
    const ROWS = 20;
    const HIDDEN = 2;
    const TOTAL = ROWS + HIDDEN;
    const LOCK_DELAY = 500;
    const MAX_RESETS = 15;
    const DAS = 145;
    const ARR = 38;
    const SOFT_RATE = 40;
    const BEST_KEY = 'zos-kallax-best';
    const MUTE_KEY = 'zos-kallax-mute';

    const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    const COLORS = {
      I: '#8be9fd',
      O: '#f1fa8c',
      T: '#bd93f9',
      S: '#50fa7b',
      Z: '#ff5555',
      L: '#ffb86c',
      J: '#ff79c6',
    };

    // Standard SRS rotation states (y increases downward)
    const SHAPES = {
      I: [
        [[0, 1], [1, 1], [2, 1], [3, 1]],
        [[2, 0], [2, 1], [2, 2], [2, 3]],
        [[0, 2], [1, 2], [2, 2], [3, 2]],
        [[1, 0], [1, 1], [1, 2], [1, 3]],
      ],
      O: [
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [2, 1]],
      ],
      T: [
        [[1, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [1, 1], [2, 1], [1, 2]],
        [[0, 1], [1, 1], [2, 1], [1, 2]],
        [[1, 0], [0, 1], [1, 1], [1, 2]],
      ],
      S: [
        [[1, 0], [2, 0], [0, 1], [1, 1]],
        [[1, 0], [1, 1], [2, 1], [2, 2]],
        [[1, 1], [2, 1], [0, 2], [1, 2]],
        [[0, 0], [0, 1], [1, 1], [1, 2]],
      ],
      Z: [
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[2, 0], [1, 1], [2, 1], [1, 2]],
        [[0, 1], [1, 1], [1, 2], [2, 2]],
        [[1, 0], [0, 1], [1, 1], [0, 2]],
      ],
      J: [
        [[0, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [1, 1], [1, 2]],
        [[0, 1], [1, 1], [2, 1], [2, 2]],
        [[1, 0], [1, 1], [0, 2], [1, 2]],
      ],
      L: [
        [[2, 0], [0, 1], [1, 1], [2, 1]],
        [[1, 0], [1, 1], [1, 2], [2, 2]],
        [[0, 1], [1, 1], [2, 1], [0, 2]],
        [[0, 0], [1, 0], [1, 1], [1, 2]],
      ],
    };

    const KICKS_JLSTZ = {
      '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
      '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
      '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
      '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
      '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
      '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
      '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
      '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    };

    const KICKS_I = {
      '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
      '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
      '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
      '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
      '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
      '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
      '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
      '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    };

    // Web Audio retro SFX (no external assets)
    let actx = null;
    let muted = localStorage.getItem(MUTE_KEY) === '1';

    function syncMuteBtn() {
      muteBtn.textContent = muted ? 'Unmute sound' : 'Mute sound';
    }
    syncMuteBtn();

    function tone(freq, dur, type = 'triangle', vol = 0.045, slideTo = null, delay = 0) {
      if (muted) return;
      try {
        if (!actx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          actx = new AC();
        }
        if (actx.state === 'suspended') actx.resume();
        const t = actx.currentTime + delay;
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      } catch {
        // Ignore audio errors in restricted environments
      }
    }

    const sfx = {
      move: () => tone(210, 0.024, 'triangle', 0.028),
      rotate: () => tone(390, 0.042, 'triangle', 0.036, 520),
      soft: () => tone(150, 0.018, 'sine', 0.022),
      drop: () => tone(150, 0.075, 'triangle', 0.06, 56),
      hold: () => tone(310, 0.05, 'sine', 0.032, 415),
      lock: () => tone(120, 0.04, 'triangle', 0.032, 85),
      clear: (n) => {
        const notes = n >= 4 ? [523, 659, 784, 1047] : n === 3 ? [440, 554, 659] : n === 2 ? [392, 523] : [330, 440];
        notes.forEach((f, i) => tone(f, 0.11, 'triangle', 0.048, null, i * 0.045));
      },
      level: () => [587, 740, 880].forEach((f, i) => tone(f, 0.12, 'sine', 0.04, null, i * 0.055)),
      over: () => [330, 277, 220, 165].forEach((f, i) => tone(f, 0.16, 'triangle', 0.045, null, i * 0.085)),
    };

    // Game state
    const emptyGrid = () => Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
    let grid = emptyGrid();
    let queue = [];
    let current = null;
    let holdType = null;
    let holdUsed = false;
    let state = 'idle'; // 'idle' | 'playing' | 'paused' | 'over'
    let score = 0;
    let best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    let bestAtStart = best;
    let lines = 0;
    let level = 1;
    let combo = -1;
    let b2b = false;
    let dropAcc = 0;
    let lockAcc = 0;
    let lockResets = 0;
    let lowestY = 0;
    let lastRotated = false;
    let clearingRows = [];
    let clearTimer = 0;
    let clearDuration = 140;
    let particles = [];
    let trails = [];
    let callouts = [];
    let nudge = 0;
    let raf = 0;
    let lastTs = 0;
    let dpr = 1;
    let bw = 240;
    let bh = 480;

    // Input repeat state (DAS/ARR)
    const held = { left: false, right: false, down: false };
    let activeDir = 0; // -1 or 1
    let dasTimer = 0;
    let arrTimer = 0;
    let softTimer = 0;

    const fmt = (n) => n.toLocaleString('en-US');

    function syncStats() {
      scoreEl.textContent = fmt(score);
      bestEl.textContent = fmt(best);
      linesEl.textContent = fmt(lines);
      levelEl.textContent = String(level);
    }

    function dropInterval(lvl) {
      const l = Math.min(lvl, 15) - 1;
      return Math.max(55, Math.round(1000 * Math.pow(0.8 - l * 0.007, l)));
    }

    function refillQueue() {
      while (queue.length < 7) {
        const bag = TYPES.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        queue.push(...bag);
      }
    }

    function cellsOf(p, dx = 0, dy = 0, rot = p.rot) {
      return SHAPES[p.type][rot].map(([cx, cy]) => [p.x + cx + dx, p.y + cy + dy]);
    }

    function fits(p, dx = 0, dy = 0, rot = p.rot) {
      return cellsOf(p, dx, dy, rot).every(([x, y]) =>
        x >= 0 && x < COLS && y < TOTAL && (y < 0 || !grid[y][x])
      );
    }

    function ghostY(p) {
      let dy = 0;
      while (fits(p, 0, dy + 1)) dy++;
      return p.y + dy;
    }

    function spawn(type = null) {
      refillQueue();
      const t = type || queue.shift();
      refillQueue();
      const piece = { type: t, rot: 0, x: 3, y: 1 };
      if (!fits(piece)) {
        piece.y = 0;
        if (!fits(piece)) {
          current = null;
          triggerGameOver();
          return;
        }
      }
      current = piece;
      dropAcc = 0;
      lockAcc = 0;
      lockResets = 0;
      lowestY = piece.y;
      lastRotated = false;
      drawSide();
    }

    function clearInputs() {
      held.left = false;
      held.right = false;
      held.down = false;
      activeDir = 0;
      dasTimer = 0;
      arrTimer = 0;
      softTimer = 0;
    }

    function showOverlay(mode, isNewBest = false) {
      overlay.hidden = false;
      ovTitle.classList.toggle('over', mode === 'over');
      ovRestartBtn.hidden = mode !== 'paused';
      if (mode === 'idle') {
        ovTitle.textContent = 'KALLAX';
        ovSub.textContent = 'Shelf at 98%. Fit one more.';
        ovMeta.hidden = best === 0;
        ovMeta.textContent = `Best: ${fmt(best)}`;
        startBtn.textContent = 'Start';
      } else if (mode === 'paused') {
        ovTitle.textContent = 'Paused';
        ovSub.textContent = 'The boxes can wait.';
        ovMeta.hidden = true;
        startBtn.textContent = 'Resume';
      } else {
        ovTitle.textContent = 'Shelf full';
        ovSub.textContent = isNewBest
          ? 'New best. Still need another shelf.'
          : '100% capacity. Buy another Kallax.';
        ovMeta.hidden = false;
        ovMeta.textContent = `${fmt(score)} pts · ${lines} ${lines === 1 ? 'line' : 'lines'}`;
        startBtn.textContent = 'Play again';
      }
    }

    function addScore(pts) {
      if (!pts) return;
      score += pts;
      if (score > best) {
        best = score;
        localStorage.setItem(BEST_KEY, String(best));
      }
      syncStats();
    }

    function pushCallout(text, color, yRow = 7) {
      callouts.push({ text, color, y: Math.max(2, Math.min(ROWS - 3, yRow)), life: 1, max: 1100 });
    }

    function startGame() {
      bestAtStart = best;
      grid = emptyGrid();
      queue = [];
      holdType = null;
      holdUsed = false;
      score = 0;
      lines = 0;
      level = 1;
      combo = -1;
      b2b = false;
      clearingRows = [];
      clearTimer = 0;
      particles = [];
      trails = [];
      callouts = [];
      nudge = 0;
      clearInputs();
      state = 'playing';
      overlay.hidden = true;
      pauseBtn.disabled = false;
      pauseBtn.textContent = 'Pause';
      syncStats();
      resize();
      spawn();
      drawSide();
      drawBoard();
      ensureLoop();
      win.focus({ preventScroll: true });
    }

    function pauseGame() {
      if (state !== 'playing') return;
      state = 'paused';
      clearInputs();
      pauseBtn.textContent = 'Resume';
      showOverlay('paused');
      drawBoard();
    }

    function resumeGame() {
      if (state !== 'paused') return;
      state = 'playing';
      overlay.hidden = true;
      pauseBtn.textContent = 'Pause';
      clearInputs();
      lastTs = performance.now();
      ensureLoop();
      win.focus({ preventScroll: true });
    }

    function triggerGameOver() {
      state = 'over';
      clearInputs();
      pauseBtn.disabled = true;
      pauseBtn.textContent = 'Pause';
      sfx.over();
      showOverlay('over', score > 0 && score > bestAtStart);
      drawBoard();
      ensureLoop();
    }

    function onGroundedAdjust() {
      if (current && !fits(current, 0, 1) && lockResets < MAX_RESETS) {
        lockAcc = 0;
        lockResets++;
      }
    }

    function moveX(dir) {
      if (state !== 'playing' || !current || clearingRows.length) return false;
      if (!fits(current, dir, 0)) return false;
      current.x += dir;
      lastRotated = false;
      onGroundedAdjust();
      sfx.move();
      return true;
    }

    function moveDown(isSoft = false) {
      if (state !== 'playing' || !current || clearingRows.length) return false;
      if (fits(current, 0, 1)) {
        current.y++;
        dropAcc = 0;
        lastRotated = false;
        if (current.y > lowestY) {
          lowestY = current.y;
          lockResets = 0;
          lockAcc = 0;
        }
        if (isSoft) {
          addScore(1);
          sfx.soft();
        }
        return true;
      }
      return false;
    }

    function rotate(dir) {
      if (state !== 'playing' || !current || clearingRows.length) return false;
      if (current.type === 'O') return false;
      const from = current.rot;
      const to = (from + dir + 4) % 4;
      const table = current.type === 'I' ? KICKS_I : KICKS_JLSTZ;
      const kicks = table[`${from}>${to}`];
      for (const [kx, ky] of kicks) {
        if (fits(current, kx, ky, to)) {
          current.x += kx;
          current.y += ky;
          current.rot = to;
          lastRotated = true;
          onGroundedAdjust();
          sfx.rotate();
          return true;
        }
      }
      return false;
    }

    function hardDrop() {
      if (state !== 'playing' || !current || clearingRows.length) return;
      const startY = current.y;
      const targetY = ghostY(current);
      const dist = targetY - startY;
      if (dist > 0) {
        if (!reduced.matches) {
          const xs = cellsOf(current).map(([x]) => x);
          const minX = Math.min(...xs);
          const maxX = Math.max(...xs);
          trails.push({
            minX,
            maxX,
            y0: Math.max(0, startY - HIDDEN),
            y1: Math.max(0, targetY - HIDDEN + 1.5),
            color: COLORS[current.type],
            life: 1,
          });
        }
        current.y = targetY;
        lastRotated = false;
        addScore(dist * 2);
      }
      if (!reduced.matches) nudge = Math.min(3, 1.4 + dist * 0.08);
      sfx.drop();
      lockPiece(true);
    }

    function holdPiece() {
      if (state !== 'playing' || !current || holdUsed || clearingRows.length) return;
      const swap = holdType;
      holdType = current.type;
      holdUsed = true;
      sfx.hold();
      spawn(swap);
      drawSide();
    }

    function isTSpin(p) {
      if (p.type !== 'T' || !lastRotated) return false;
      const cx = p.x + 1;
      const cy = p.y + 1;
      const corners = [[cx - 1, cy - 1], [cx + 1, cy - 1], [cx - 1, cy + 1], [cx + 1, cy + 1]];
      let blocked = 0;
      for (const [x, y] of corners) {
        if (x < 0 || x >= COLS || y >= TOTAL || (y >= 0 && grid[y][x])) blocked++;
      }
      return blocked >= 3;
    }

    function lockPiece(fromHardDrop = false) {
      if (!current) return;
      const tspin = isTSpin(current);
      const cells = cellsOf(current);
      let anyVisible = false;
      for (const [x, y] of cells) {
        if (y >= 0 && y < TOTAL) grid[y][x] = current.type;
        if (y >= HIDDEN) anyVisible = true;
      }
      const midRow = cells.reduce((s, [, y]) => s + y, 0) / cells.length - HIDDEN;
      current = null;
      holdUsed = false;
      if (!fromHardDrop) sfx.lock();

      if (!anyVisible) {
        triggerGameOver();
        return;
      }

      const full = [];
      for (let y = 0; y < TOTAL; y++) {
        if (grid[y].every(Boolean)) full.push(y);
      }

      if (full.length) {
        combo++;
        const n = full.length;
        const base = tspin ? [0, 800, 1200, 1600][n] : [0, 100, 300, 500, 800][n];
        const difficult = tspin || n === 4;
        const b2bMult = difficult && b2b ? 1.5 : 1;
        b2b = difficult;
        const pts = Math.round(base * level * b2bMult) + (combo > 0 ? 50 * combo * level : 0);
        addScore(pts);

        const label = tspin
          ? ['T-Spin', 'T-Spin Single', 'T-Spin Double', 'T-Spin Triple'][n]
          : ['', 'Single', 'Double', 'Triple', 'Quad!'][n];
        const color = n === 4 ? '#50fa7b' : tspin ? '#ff79c6' : n === 3 ? '#bd93f9' : '#8be9fd';
        const anchor = full[0] - HIDDEN;
        if (n >= 2 || tspin) pushCallout(`${label} +${fmt(pts)}`, color, anchor);
        if (b2bMult > 1) pushCallout('Back-to-Back', '#f1fa8c', anchor - 1.2);
        if (combo > 0) pushCallout(`Combo x${combo + 1}`, '#ffb86c', anchor + 1.2);

        if (!reduced.matches) {
          const cell = bw / COLS;
          for (const row of full) {
            if (row < HIDDEN) continue;
            for (let x = 0; x < COLS; x++) {
              const col = COLORS[grid[row][x]];
              for (let k = 0; k < 2; k++) {
                particles.push({
                  x: (x + 0.25 + Math.random() * 0.5) * cell,
                  y: (row - HIDDEN + 0.25 + Math.random() * 0.5) * cell,
                  vx: (Math.random() - 0.5) * 110,
                  vy: -25 - Math.random() * 85,
                  size: 2.5 + Math.random() * 2,
                  color: col,
                  life: 1,
                });
              }
            }
          }
        }

        clearingRows = full;
        clearDuration = reduced.matches ? 75 : 140;
        clearTimer = clearDuration;
        sfx.clear(n);
      } else {
        combo = -1;
        if (tspin) {
          addScore(200 * level);
          pushCallout('T-Spin', '#ff79c6', midRow);
        }
        spawn();
      }
      drawSide();
    }

    function finishClear() {
      const n = clearingRows.length;
      const cleared = new Set(clearingRows);
      grid = grid.filter((_, y) => !cleared.has(y));
      while (grid.length < TOTAL) grid.unshift(Array(COLS).fill(null));
      clearingRows = [];

      // Perfect clear bonus
      if (grid.every(row => row.every(c => !c))) {
        const bonus = 2000 * level;
        addScore(bonus);
        pushCallout(`Empty shelf! +${fmt(bonus)}`, '#f1fa8c', 9);
      }

      lines += n;
      const nextLevel = Math.floor(lines / 10) + 1;
      if (nextLevel > level) {
        level = nextLevel;
        pushCallout(`Level ${level}`, '#50fa7b', 6);
        sfx.level();
      }
      syncStats();
      spawn();
    }

    // Rendering
    function sizeCanvas(canvas, ctx, w, h) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = board.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        bw = rect.width;
        bh = rect.height;
        sizeCanvas(board, bctx, bw, bh);
      }
      const hr = holdCanvas.getBoundingClientRect();
      if (hr.width > 0) sizeCanvas(holdCanvas, hctx, hr.width, hr.height);
      const nr = nextCanvas.getBoundingClientRect();
      if (nr.width > 0) sizeCanvas(nextCanvas, nctx, nr.width, nr.height);
    }

    function drawTile(ctx, x, y, size, color, alpha = 1, tint = 0) {
      const padPx = 1;
      const s = size - padPx * 2;
      const px = x + padPx;
      const py = y + padPx;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(px, py, s, s);
      // Crisp retro bevel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(px, py, s, 2);
      ctx.fillRect(px, py, 2, s);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(px, py + s - 2, s, 2);
      ctx.fillRect(px + s - 2, py, 2, s);
      if (s >= 14) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(px + 4, py + 4, s - 8, s - 8);
      }
      if (tint > 0) {
        ctx.fillStyle = `rgba(248, 248, 242, ${tint})`;
        ctx.fillRect(px, py, s, s);
      }
      ctx.restore();
    }

    function drawMini(ctx, type, boxW, boxH, offsetY = 0, alpha = 1) {
      const shape = SHAPES[type][0];
      const xs = shape.map(([x]) => x);
      const ys = shape.map(([, y]) => y);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const cols = maxX - minX + 1;
      const rows = maxY - minY + 1;
      const cell = Math.floor(Math.min((boxW - 10) / 4, (boxH - 8) / 2.2));
      const ox = Math.round((boxW - cols * cell) / 2);
      const oy = Math.round(offsetY + (boxH - rows * cell) / 2);
      for (const [cx, cy] of shape) {
        drawTile(ctx, ox + (cx - minX) * cell, oy + (cy - minY) * cell, cell, COLORS[type], alpha);
      }
    }

    function drawSide() {
      const hw = holdCanvas.clientWidth || 96;
      const hh = holdCanvas.clientHeight || 48;
      hctx.clearRect(0, 0, hw, hh);
      if (holdType) drawMini(hctx, holdType, hw, hh, 0, holdUsed ? 0.35 : 1);

      const nw = nextCanvas.clientWidth || 96;
      const nh = nextCanvas.clientHeight || 148;
      nctx.clearRect(0, 0, nw, nh);
      const slot = nh / 3;
      for (let i = 0; i < 3 && i < queue.length; i++) {
        drawMini(nctx, queue[i], nw, slot, i * slot, 1);
      }
    }

    function drawBoard() {
      const cell = bw / COLS;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.fillStyle = '#1e1f29';
      bctx.fillRect(0, 0, bw, bh);

      bctx.save();
      if (nudge > 0.05) bctx.translate(0, nudge);

      // Subtle 10x20 grid
      bctx.strokeStyle = 'rgba(68, 71, 90, 0.32)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      for (let x = 1; x < COLS; x++) {
        const px = Math.round(x * cell) + 0.5;
        bctx.moveTo(px, 0);
        bctx.lineTo(px, bh);
      }
      for (let y = 1; y < ROWS; y++) {
        const py = Math.round(y * cell) + 0.5;
        bctx.moveTo(0, py);
        bctx.lineTo(bw, py);
      }
      bctx.stroke();

      // Subtle 2x4 Kallax cubby dividers (every 5 cells)
      bctx.strokeStyle = 'rgba(98, 114, 164, 0.42)';
      bctx.beginPath();
      const midX = Math.round(5 * cell) + 0.5;
      bctx.moveTo(midX, 0);
      bctx.lineTo(midX, bh);
      for (const r of [5, 10, 15]) {
        const py = Math.round(r * cell) + 0.5;
        bctx.moveTo(0, py);
        bctx.lineTo(bw, py);
      }
      bctx.stroke();

      // Hard-drop trails
      for (const tr of trails) {
        const grad = bctx.createLinearGradient(0, tr.y0 * cell, 0, tr.y1 * cell);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(1, tr.color);
        bctx.save();
        bctx.globalAlpha = tr.life * 0.16;
        bctx.fillStyle = grad;
        bctx.fillRect(tr.minX * cell, tr.y0 * cell, (tr.maxX - tr.minX + 1) * cell, (tr.y1 - tr.y0) * cell);
        bctx.restore();
      }

      // Locked blocks
      const clearingSet = new Set(clearingRows);
      const clearProgress = clearingRows.length ? clearTimer / clearDuration : 0;
      for (let y = HIDDEN; y < TOTAL; y++) {
        const isClearing = clearingSet.has(y);
        for (let x = 0; x < COLS; x++) {
          const t = grid[y][x];
          if (!t) continue;
          if (isClearing) {
            drawTile(bctx, x * cell, (y - HIDDEN) * cell, cell, COLORS[t], clearProgress, 0.65);
          } else {
            drawTile(bctx, x * cell, (y - HIDDEN) * cell, cell, COLORS[t]);
          }
        }
      }

      // Ghost & active piece
      if (current && !clearingRows.length) {
        const gy = ghostY(current);
        const col = COLORS[current.type];
        if (gy > current.y) {
          bctx.save();
          bctx.strokeStyle = col;
          bctx.fillStyle = col;
          bctx.lineWidth = 1.5;
          for (const [cx, cy] of SHAPES[current.type][current.rot]) {
            const x = current.x + cx;
            const y = gy + cy;
            if (y < HIDDEN) continue;
            bctx.globalAlpha = 0.09;
            bctx.fillRect(x * cell + 2, (y - HIDDEN) * cell + 2, cell - 4, cell - 4);
            bctx.globalAlpha = 0.55;
            bctx.strokeRect(x * cell + 2.25, (y - HIDDEN) * cell + 2.25, cell - 4.5, cell - 4.5);
          }
          bctx.restore();
        }
        const lockTint = !fits(current, 0, 1) ? Math.min(0.24, (lockAcc / LOCK_DELAY) * 0.24) : 0;
        for (const [x, y] of cellsOf(current)) {
          if (y < HIDDEN) continue;
          drawTile(bctx, x * cell, (y - HIDDEN) * cell, cell, col, 1, lockTint);
        }
      }

      // Particles
      for (const p of particles) {
        bctx.save();
        bctx.globalAlpha = p.life;
        bctx.fillStyle = p.color;
        bctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        bctx.restore();
      }

      bctx.restore();

      // Callouts
      if (callouts.length) {
        bctx.save();
        bctx.font = `700 ${Math.max(11, Math.round(cell * 0.52))}px "Fira Code", monospace`;
        bctx.textAlign = 'center';
        bctx.textBaseline = 'middle';
        for (const c of callouts) {
          const drift = reduced.matches ? 0 : (1 - c.life) * 20;
          const cy = c.y * cell + cell * 0.5 - drift;
          bctx.globalAlpha = Math.min(1, c.life * 1.4);
          bctx.fillStyle = 'rgba(20, 21, 29, 0.85)';
          bctx.fillText(c.text, bw / 2 + 1, cy + 1);
          bctx.fillStyle = c.color;
          bctx.fillText(c.text, bw / 2, cy);
        }
        bctx.restore();
      }
    }

    function updateEffects(dt) {
      const sec = dt / 1000;
      nudge *= Math.pow(0.001, sec);
      if (nudge < 0.05) nudge = 0;
      for (let i = trails.length - 1; i >= 0; i--) {
        trails[i].life -= dt / 130;
        if (trails[i].life <= 0) trails.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * sec;
        p.y += p.vy * sec;
        p.vy += 320 * sec;
        p.life -= dt / 420;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = callouts.length - 1; i >= 0; i--) {
        callouts[i].life -= dt / callouts[i].max;
        if (callouts[i].life <= 0) callouts.splice(i, 1);
      }
    }

    function tick(ts) {
      const dt = Math.min(ts - lastTs, 50);
      lastTs = ts;

      if (state === 'playing') {
        if (clearingRows.length) {
          clearTimer -= dt;
          if (clearTimer <= 0) finishClear();
        } else if (current) {
          // Horizontal DAS/ARR
          if (activeDir !== 0) {
            dasTimer += dt;
            if (dasTimer >= DAS) {
              arrTimer += dt;
              while (arrTimer >= ARR) {
                arrTimer -= ARR;
                if (!moveX(activeDir)) break;
              }
            }
          }
          // Soft drop repeat
          if (held.down) {
            softTimer += dt;
            while (softTimer >= SOFT_RATE) {
              softTimer -= SOFT_RATE;
              if (!moveDown(true)) break;
            }
          }
          // Gravity & lock delay
          if (current) {
            if (fits(current, 0, 1)) {
              lockAcc = 0;
              dropAcc += dt;
              const iv = dropInterval(level);
              while (dropAcc >= iv) {
                dropAcc -= iv;
                if (!moveDown(false)) break;
              }
            } else {
              dropAcc = 0;
              lockAcc += dt;
              if (lockAcc >= LOCK_DELAY) lockPiece(false);
            }
          }
        }
      }

      updateEffects(dt);
      drawBoard();

      const hasFx = nudge > 0 || trails.length || particles.length || callouts.length;
      if (state === 'playing' || (state === 'over' && hasFx)) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    }

    function ensureLoop() {
      if (raf) return;
      lastTs = performance.now();
      raf = requestAnimationFrame(tick);
    }

    function isFocusedApp() {
      return boot.hidden
        && modal.style.display !== 'flex'
        && win.style.display !== 'none'
        && !win.classList.contains('shaded')
        && win.classList.contains('active');
    }

    function pressDir(dir) {
      if (dir === -1) held.left = true;
      else held.right = true;
      if (activeDir !== dir) {
        activeDir = dir;
        dasTimer = 0;
        arrTimer = 0;
        moveX(dir);
      }
    }

    function releaseDir(dir) {
      if (dir === -1) held.left = false;
      else held.right = false;
      if (activeDir === dir) {
        if (held.left) { activeDir = -1; dasTimer = 0; arrTimer = 0; }
        else if (held.right) { activeDir = 1; dasTimer = 0; arrTimer = 0; }
        else { activeDir = 0; }
      }
    }

    function pressDown() {
      if (!held.down) {
        held.down = true;
        softTimer = 0;
        moveDown(true);
      }
    }

    function releaseDown() {
      held.down = false;
      softTimer = 0;
    }

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (!isFocusedApp()) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const code = e.code;
      if (code === 'KeyP') {
        e.preventDefault();
        if (state === 'playing') pauseGame();
        else if (state === 'paused') resumeGame();
        return;
      }
      if (code === 'KeyM') {
        e.preventDefault();
        muted = !muted;
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
        syncMuteBtn();
        return;
      }
      if (code === 'KeyR' && state !== 'idle') {
        e.preventDefault();
        startGame();
        return;
      }
      if ((code === 'Enter' || code === 'Space') && state !== 'playing' && tag !== 'BUTTON') {
        e.preventDefault();
        if (state === 'paused') resumeGame();
        else startGame();
        return;
      }
      if (state !== 'playing') {
        if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(code)) {
          e.preventDefault();
        }
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (code === 'ArrowLeft' || code === 'KeyA') pressDir(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') pressDir(1);
      else if (code === 'ArrowDown' || code === 'KeyS') pressDown();
      else if (code === 'ArrowUp' || code === 'KeyX' || code === 'KeyW') rotate(1);
      else if (code === 'KeyZ') rotate(-1);
      else if (code === 'Space') hardDrop();
      else if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') holdPiece();
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') releaseDir(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') releaseDir(1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') releaseDown();
    });

    // Touch controls
    pad.querySelectorAll('[data-kx]').forEach((btn) => {
      const action = btn.dataset.kx;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        bringToFront(win);
        if (state !== 'playing') return;
        btn.setPointerCapture(e.pointerId);
        if (action === 'left') pressDir(-1);
        else if (action === 'right') pressDir(1);
        else if (action === 'down') pressDown();
        else if (action === 'rotCW') rotate(1);
        else if (action === 'drop') hardDrop();
        else if (action === 'hold') holdPiece();
      });
      const release = () => {
        if (action === 'left') releaseDir(-1);
        else if (action === 'right') releaseDir(1);
        else if (action === 'down') releaseDown();
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    });

    // Re-focus window container cleanly after button clicks so Space drops without stray outline
    const releaseBtn = () => win.focus({ preventScroll: true });
    startBtn.addEventListener('click', () => {
      if (state === 'paused') resumeGame();
      else startGame();
    });
    ovRestartBtn.addEventListener('click', () => startGame());
    restartBtn.addEventListener('click', () => { releaseBtn(); startGame(); });
    pauseBtn.addEventListener('click', () => {
      releaseBtn();
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
    });
    muteBtn.addEventListener('click', () => {
      releaseBtn();
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      syncMuteBtn();
    });

    // Auto-pause on tab hide / window blur
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseGame();
    });
    window.addEventListener('blur', pauseGame);
    window.addEventListener('resize', () => {
      if (win.style.display !== 'none' && !win.classList.contains('shaded')) {
        resize();
        drawSide();
        drawBoard();
      }
    });

    function onOpen() {
      if (!narrow.matches) {
        const maxTop = Math.max(28, window.innerHeight - win.offsetHeight - 12);
        const curTop = parseFloat(win.style.top) || 52;
        if (curTop > maxTop) win.style.top = `${maxTop}px`;
        const maxLeft = Math.max(8, window.innerWidth - win.offsetWidth - 8);
        const curLeft = parseFloat(win.style.left) || 460;
        if (curLeft > maxLeft) win.style.left = `${maxLeft}px`;
      }
      resize();
      syncStats();
      drawSide();
      win.focus({ preventScroll: true });
      if (state === 'idle') showOverlay('idle');
      drawBoard();
    }

    syncStats();
    showOverlay('idle');
    return { onOpen, pause: pauseGame };
  })();

  // ---------- Reversi.app ----------
  reversi = (() => {
    const win = $('reversi-window');
    const boardEl = $('reversi-board');
    const statusEl = $('reversi-status');
    const metaEl = $('reversi-meta');
    const card1 = $('rev-card-1');
    const card2 = $('rev-card-2');
    const name1 = $('rev-name-1');
    const name2 = $('rev-name-2');
    const count1 = $('rev-count-1');
    const count2 = $('rev-count-2');
    const meter1 = $('rev-meter-1');
    const meter2 = $('rev-meter-2');
    const undoBtn = $('rev-undo');
    const newBtn = $('rev-new');
    const muteBtn = $('rev-mute');
    const modeBtns = win.querySelectorAll('[data-rev-mode]');

    const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    const CORNERS = [0, 7, 56, 63];
    // Corner index -> its adjacent C and X squares (penalized only while the corner stays empty)
    const CORNER_ADJ = [
      [0, [1, 8], [9]],
      [7, [6, 15], [14]],
      [56, [48, 57], [49]],
      [63, [55, 62], [54]],
    ];
    const WEIGHTS = [
      100, -20, 10, 5, 5, 10, -20, 100,
      -20, -45, -2, -2, -2, -2, -45, -20,
      10, -2, 2, 1, 1, 2, -2, 10,
      5, -2, 1, 1, 1, 1, -2, 5,
      5, -2, 1, 1, 1, 1, -2, 5,
      10, -2, 2, 1, 1, 2, -2, 10,
      -20, -45, -2, -2, -2, -2, -45, -20,
      100, -20, 10, 5, 5, 10, -20, 100,
    ];
    const STATS_KEY = 'zos-reversi-stats';
    const MUTE_KEY = 'zos-reversi-mute';

    // Gentle Web Audio tabletop SFX
    let actx = null;
    let muted = localStorage.getItem(MUTE_KEY) === '1';
    const syncMute = () => { muteBtn.textContent = muted ? 'Unmute' : 'Mute'; };
    syncMute();

    function tone(freq, dur, type = 'sine', vol = 0.04, slideTo = null, delay = 0) {
      if (muted) return;
      try {
        if (!actx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          actx = new AC();
        }
        if (actx.state === 'suspended') actx.resume();
        const t = actx.currentTime + delay;
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      } catch {
        // Ignore audio errors in restricted environments
      }
    }

    const sfx = {
      place: () => tone(260, 0.04, 'sine', 0.045, 180),
      flip: (i, delayMs) => tone(340 + Math.min(i, 10) * 32, 0.04, 'triangle', 0.032, null, delayMs / 1000),
      pass: () => { tone(240, 0.08, 'sine', 0.035); tone(200, 0.1, 'sine', 0.035, null, 0.09); },
      win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 'triangle', 0.042, null, i * 0.06)),
      lose: () => [330, 277, 220].forEach((f, i) => tone(f, 0.15, 'triangle', 0.04, null, i * 0.085)),
      draw: () => { tone(330, 0.11, 'sine', 0.036); tone(494, 0.14, 'sine', 0.036, null, 0.08); },
    };

    function loadStats() {
      try {
        const s = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
        return { w: +s.w || 0, l: +s.l || 0, d: +s.d || 0 };
      } catch {
        return { w: 0, l: 0, d: 0 };
      }
    }

    function saveStats() {
      try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* ignore */ }
    }

    // Build 64 accessible board cells once
    const cells = [];
    const discs = [];
    for (let i = 0; i < 64; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rev-cell';
      btn.dataset.idx = String(i);
      btn.setAttribute('role', 'gridcell');
      btn.tabIndex = i === 19 ? 0 : -1;
      const disc = document.createElement('span');
      disc.className = 'rev-disc';
      disc.hidden = true;
      btn.append(disc);
      boardEl.append(btn);
      cells.push(btn);
      discs.push(disc);
    }

    // State
    let board = new Uint8Array(64);
    let turn = 1; // 1 = Cyan (You / P1), 2 = Pink (CPU / P2)
    let mode = 'casual'; // 'casual' | 'sharp' | '2p'
    let lastMove = -1;
    let over = false;
    let thinking = false;
    let undoStack = [];
    let validMap = new Map();
    let baseStatus = '';
    let baseStatusCls = '';
    let stats = loadStats();
    let gen = 0;
    let timers = [];

    const opp = (p) => (p === 1 ? 2 : 1);
    const labelOf = (p) => (mode === '2p' ? `P${p}` : (p === 1 ? 'You' : 'CPU'));

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function after(ms, fn) {
      const myGen = gen;
      const id = setTimeout(() => {
        timers = timers.filter(t => t !== id);
        if (myGen === gen) fn();
      }, ms);
      timers.push(id);
    }

    function getFlips(b, idx, p) {
      if (b[idx] !== 0) return [];
      const r0 = idx >> 3;
      const c0 = idx & 7;
      const other = opp(p);
      const out = [];
      for (const [dr, dc] of DIRS) {
        let r = r0 + dr;
        let c = c0 + dc;
        const line = [];
        while (r >= 0 && r < 8 && c >= 0 && c < 8) {
          const i = (r << 3) | c;
          if (b[i] === other) {
            line.push(i);
          } else if (b[i] === p) {
            if (line.length) out.push(...line);
            break;
          } else {
            break;
          }
          r += dr;
          c += dc;
        }
      }
      return out;
    }

    function getMoves(b, p) {
      const moves = [];
      for (let i = 0; i < 64; i++) {
        if (b[i] !== 0) continue;
        const flips = getFlips(b, i, p);
        if (flips.length) moves.push({ idx: i, flips });
      }
      return moves;
    }

    function applyMove(b, idx, flips, p) {
      const next = b.slice();
      next[idx] = p;
      for (const i of flips) next[i] = p;
      return next;
    }

    function countsOf(b) {
      let c1 = 0, c2 = 0;
      for (let i = 0; i < 64; i++) {
        if (b[i] === 1) c1++;
        else if (b[i] === 2) c2++;
      }
      return [c1, c2];
    }

    // AI (Casual & Sharp alpha-beta negamax)
    function evaluate(b, p) {
      const other = opp(p);
      let score = 0;
      let cMe = 0, cOp = 0;
      for (let i = 0; i < 64; i++) {
        const v = b[i];
        if (v === p) { score += WEIGHTS[i]; cMe++; }
        else if (v === other) { score -= WEIGHTS[i]; cOp++; }
      }
      // Remove penalty on C/X squares once their adjacent corner is occupied
      for (const [corner, cs, xs] of CORNER_ADJ) {
        if (b[corner] === 0) continue;
        const ownerSign = b[corner] === p ? 1 : -1;
        for (const i of cs) {
          if (b[i] === p) score += 20;
          else if (b[i] === other) score -= 20;
          if (b[i] === b[corner]) score += 12 * ownerSign;
        }
        for (const i of xs) {
          if (b[i] === p) score += 45;
          else if (b[i] === other) score -= 45;
        }
      }
      const myMoves = getMoves(b, p).length;
      const opMoves = getMoves(b, other).length;
      score += (myMoves - opMoves) * 9;
      if (cMe + cOp >= 48) score += (cMe - cOp) * 3;
      return score;
    }

    function pickCpuMove(b, moves) {
      if (moves.length === 1) return moves[0];
      if (mode === 'casual') {
        const scored = moves.map(m => ({
          m,
          s: m.flips.length * 4 + (CORNERS.includes(m.idx) ? 28 : 0) + Math.random() * 14,
        })).sort((a, b2) => b2.s - a.s);
        return scored[0].m;
      }

      // Sharp: depth-4 alpha-beta, or exact endgame solve when <= 10 empty squares
      const [c1, c2] = countsOf(b);
      const empties = 64 - c1 - c2;
      const maxDepth = empties <= 9 ? empties : 4;
      let nodes = 0;
      const NODE_LIMIT = 8000;

      function negamax(state, p, depth, alpha, beta, passed) {
        nodes++;
        const ms = getMoves(state, p);
        if (!ms.length) {
          if (passed) {
            const [a, bCnt] = countsOf(state);
            const diff = p === 1 ? a - bCnt : bCnt - a;
            return diff === 0 ? 0 : (diff > 0 ? 10000 + diff : -10000 + diff);
          }
          return -negamax(state, opp(p), depth, -beta, -alpha, true);
        }
        if (depth === 0 || nodes >= NODE_LIMIT) return evaluate(state, p);
        ms.sort((x, y) => (WEIGHTS[y.idx] + y.flips.length * 2) - (WEIGHTS[x.idx] + x.flips.length * 2));
        let best = -Infinity;
        for (const m of ms) {
          const val = -negamax(applyMove(state, m.idx, m.flips, p), opp(p), depth - 1, -beta, -alpha, false);
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (alpha >= beta) break;
        }
        return best;
      }

      moves.sort((x, y) => (WEIGHTS[y.idx] + y.flips.length * 2) - (WEIGHTS[x.idx] + x.flips.length * 2));
      let bestScore = -Infinity;
      let bestMoves = [];
      for (const m of moves) {
        const val = -negamax(applyMove(b, m.idx, m.flips, 2), 1, maxDepth - 1, -Infinity, -bestScore + 1, false);
        if (val > bestScore) {
          bestScore = val;
          bestMoves = [m];
        } else if (val === bestScore) {
          bestMoves.push(m);
        }
      }
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    // Rendering
    function setStatus(text, cls = '', temporary = false) {
      if (!temporary) {
        baseStatus = text;
        baseStatusCls = cls;
      }
      statusEl.textContent = text;
      statusEl.className = 'reversi-status' + (cls ? ` ${cls}` : '');
    }

    function clearPreview() {
      for (let i = 0; i < 64; i++) cells[i].classList.remove('will-flip');
      if (!over && !thinking && baseStatus) setStatus(baseStatus, baseStatusCls, true);
    }

    function showPreview(idx) {
      clearPreview();
      if (over || thinking) return;
      const flips = validMap.get(idx);
      if (!flips) return;
      for (const f of flips) cells[f].classList.add('will-flip');
      setStatus(`Flips ${flips.length} ${flips.length === 1 ? 'disc' : 'discs'}`, '', true);
    }

    function syncHud() {
      const [c1, c2] = countsOf(board);
      const total = c1 + c2 || 1;
      name1.textContent = labelOf(1);
      name2.textContent = labelOf(2);
      count1.textContent = String(c1);
      count2.textContent = String(c2);
      meter1.style.width = `${(c1 / total) * 100}%`;
      meter2.style.width = `${(c2 / total) * 100}%`;
      card1.classList.toggle('turn', !over && turn === 1);
      card2.classList.toggle('turn', !over && turn === 2);
      undoBtn.disabled = undoStack.length === 0 || thinking || over;
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.revMode === mode)));
      if (mode === '2p') {
        metaEl.textContent = 'Pass-and-play · Flank discs to flip them.';
      } else {
        const played = stats.w + stats.l + stats.d;
        metaEl.textContent = played
          ? `vs CPU · ${stats.w}W – ${stats.l}L – ${stats.d}D`
          : 'Flank opponent discs to flip them.';
      }
    }

    function renderBoard(skipSet = null) {
      const showHints = !over && !(mode !== '2p' && turn === 2);
      boardEl.style.setProperty('--rev-turn', turn === 1 ? 'var(--cyan)' : 'var(--pink)');
      for (let i = 0; i < 64; i++) {
        const cell = cells[i];
        const disc = discs[i];
        const v = board[i];
        const flips = showHints ? validMap.get(i) : null;
        cell.classList.toggle('valid', Boolean(flips));
        cell.classList.toggle('last', i === lastMove);
        cell.classList.remove('will-flip');
        cell.setAttribute('aria-disabled', String(!flips));
        const r = (i >> 3) + 1;
        const c = (i & 7) + 1;
        const stateLabel = v === 0
          ? (flips ? `empty, valid move, flips ${flips.length}` : 'empty')
          : `${labelOf(v)} disc`;
        cell.setAttribute('aria-label', `Row ${r}, column ${c}, ${stateLabel}`);
        if (skipSet && skipSet.has(i)) continue;
        disc.classList.remove('pop', 'flip');
        disc.style.removeProperty('--flip-delay');
        if (v === 0) {
          disc.hidden = true;
        } else {
          disc.hidden = false;
          disc.classList.toggle('p1', v === 1);
          disc.classList.toggle('p2', v === 2);
        }
      }
      // Keep roving tabindex on a valid move (or center cell) so Tab reaches the board cleanly
      const firstValid = showHints ? validMap.keys().next().value : undefined;
      const focusIdx = firstValid ?? (lastMove >= 0 ? lastMove : 27);
      for (let i = 0; i < 64; i++) cells[i].tabIndex = i === focusIdx ? 0 : -1;
    }

    function refreshMoves() {
      validMap = new Map();
      for (const m of getMoves(board, turn)) validMap.set(m.idx, m.flips);
    }

    function isVisible() {
      return win.style.display !== 'none' && !win.classList.contains('shaded');
    }

    function finishGame() {
      over = true;
      thinking = false;
      validMap = new Map();
      const [c1, c2] = countsOf(board);
      const myCorners = CORNERS.filter(i => board[i] === 1).length;
      const diff = Math.abs(c1 - c2);
      if (c1 === c2) {
        if (mode !== '2p') { stats.d++; saveStats(); }
        setStatus(`Draw ${c1}–${c2}. Even board.`, 'draw');
        sfx.draw();
      } else if (c1 > c2) {
        if (mode !== '2p') { stats.w++; saveStats(); }
        const note = c2 === 0 ? 'Clean sweep.' : myCorners >= 3 ? 'Corners did the work.' : diff <= 4 ? 'Close one.' : '';
        setStatus(`${mode === '2p' ? 'P1 wins' : 'You win'} ${c1}–${c2}.${note ? ' ' + note : ''}`, 'win');
        sfx.win();
      } else {
        if (mode !== '2p') { stats.l++; saveStats(); }
        const note = c1 === 0 ? 'Clean sweep.' : diff <= 4 ? 'Close one.' : '';
        setStatus(`${mode === '2p' ? 'P2 wins' : 'CPU wins'} ${c2}–${c1}.${note ? ' ' + note : ''}`, 'lose');
        if (mode === '2p') sfx.win();
        else sfx.lose();
      }
      syncHud();
      renderBoard();
    }

    function scheduleCpu(delayMs = 460) {
      if (over || mode === '2p' || turn !== 2 || !isVisible()) return;
      thinking = true;
      syncHud();
      setStatus('CPU thinking...');
      after(delayMs, () => {
        if (over || mode === '2p' || turn !== 2 || !isVisible()) { thinking = false; return; }
        const moves = getMoves(board, 2);
        if (!moves.length) {
          advanceTurn(0, true);
          return;
        }
        const choice = pickCpuMove(board, moves);
        playMove(choice.idx, choice.flips, false);
      });
    }

    function advanceTurn(rippleMs = 0, alreadyCheckedPass = false, skip = null) {
      thinking = false;
      refreshMoves();
      if (validMap.size === 0 && !alreadyCheckedPass) {
        const passed = labelOf(turn);
        turn = opp(turn);
        refreshMoves();
        if (validMap.size === 0) {
          after(rippleMs + 120, finishGame);
          return;
        }
        sfx.pass();
        const nextLabel = mode !== '2p' && turn === 1 ? 'your turn again.' : `turn passes to ${labelOf(turn)}.`;
        setStatus(`${passed} has no moves — ${nextLabel}`);
        syncHud();
        renderBoard(skip);
        if (mode !== '2p' && turn === 2) scheduleCpu(rippleMs + 650);
        return;
      }
      if (validMap.size === 0) {
        after(rippleMs + 120, finishGame);
        return;
      }
      syncHud();
      if (mode !== '2p' && turn === 2) {
        scheduleCpu(Math.max(420, rippleMs + 220));
      } else {
        const n = validMap.size;
        const prefix = mode === '2p' ? `${labelOf(turn)}'s turn` : 'Your turn';
        setStatus(`${prefix} · ${n} ${n === 1 ? 'move' : 'moves'}`);
      }
    }

    function playMove(idx, flips, saveUndo = true) {
      if (over) return;
      if (saveUndo) {
        undoStack.push({ board: board.slice(), turn, lastMove });
      }
      const p = turn;
      board[idx] = p;
      for (const f of flips) board[f] = p;
      lastMove = idx;
      turn = opp(p);

      // Animate placed disc + staggered ripple flip
      const r0 = idx >> 3;
      const c0 = idx & 7;
      const skip = new Set();
      let maxDelay = 0;

      sfx.place();
      if (!reduced.matches) {
        const ordered = flips
          .map(f => ({ f, d: Math.max(Math.abs((f >> 3) - r0), Math.abs((f & 7) - c0)) }))
          .sort((a, b2) => a.d - b2.d);
        ordered.forEach(({ f, d }, k) => {
          const delay = (d - 1) * 45;
          if (delay > maxDelay) maxDelay = delay;
          skip.add(f);
          const disc = discs[f];
          disc.classList.remove('flip', 'pop');
          disc.style.setProperty('--flip-delay', `${delay}ms`);
          void disc.offsetWidth;
          disc.classList.add('flip');
          after(delay + 100, () => {
            disc.classList.toggle('p1', p === 1);
            disc.classList.toggle('p2', p === 2);
          });
          sfx.flip(k, delay + 95);
        });
      } else if (flips.length) {
        sfx.flip(0, 0);
      }

      refreshMoves();
      renderBoard(skip);
      const placed = discs[idx];
      if (!reduced.matches) {
        placed.classList.remove('pop');
        void placed.offsetWidth;
        placed.classList.add('pop');
      }
      advanceTurn(reduced.matches ? 0 : maxDelay + 180, false, skip);
    }

    function resetGame() {
      gen++;
      clearTimers();
      board = new Uint8Array(64);
      board[27] = 2; board[28] = 1;
      board[35] = 1; board[36] = 2;
      turn = 1;
      lastMove = -1;
      over = false;
      thinking = false;
      undoStack = [];
      refreshMoves();
      syncHud();
      renderBoard();
      const prefix = mode === '2p' ? "P1's turn" : 'Your turn';
      setStatus(`${prefix} · ${validMap.size} moves`);
    }

    function undoMove() {
      if (!undoStack.length || thinking || over) return;
      gen++;
      clearTimers();
      const snap = undoStack.pop();
      board = snap.board;
      turn = snap.turn;
      lastMove = snap.lastMove;
      over = false;
      refreshMoves();
      syncHud();
      renderBoard();
      const prefix = mode === '2p' ? `${labelOf(turn)}'s turn` : 'Your turn';
      setStatus(`${prefix} · ${validMap.size} ${validMap.size === 1 ? 'move' : 'moves'}`);
    }

    // Events
    boardEl.addEventListener('click', (e) => {
      const cell = e.target.closest('.rev-cell');
      if (!cell || over || thinking || (mode !== '2p' && turn === 2)) return;
      const idx = Number(cell.dataset.idx);
      const flips = validMap.get(idx);
      if (!flips) return;
      playMove(idx, flips, true);
    });

    boardEl.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const cell = e.target.closest('.rev-cell');
      if (cell) showPreview(Number(cell.dataset.idx));
    });
    boardEl.addEventListener('pointerleave', clearPreview);
    boardEl.addEventListener('focusin', (e) => {
      const cell = e.target.closest('.rev-cell');
      if (cell) showPreview(Number(cell.dataset.idx));
    });
    boardEl.addEventListener('focusout', clearPreview);

    // Arrow-key navigation across the 8x8 grid
    boardEl.addEventListener('keydown', (e) => {
      const cell = e.target.closest('.rev-cell');
      if (!cell) return;
      const idx = Number(cell.dataset.idx);
      let r = idx >> 3, c = idx & 7;
      if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
      else if (e.key === 'ArrowDown') r = Math.min(7, r + 1);
      else if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
      else if (e.key === 'ArrowRight') c = Math.min(7, c + 1);
      else return;
      e.preventDefault();
      const next = (r << 3) | c;
      cells[idx].tabIndex = -1;
      cells[next].tabIndex = 0;
      cells[next].focus({ preventScroll: true });
    });

    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.revMode;
        if (nextMode === mode) return;
        mode = nextMode;
        resetGame();
      });
    });

    undoBtn.addEventListener('click', undoMove);
    newBtn.addEventListener('click', resetGame);
    muteBtn.addEventListener('click', () => {
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      syncMute();
    });

    function onOpen() {
      if (!narrow.matches) {
        const maxTop = Math.max(28, window.innerHeight - win.offsetHeight - 12);
        const curTop = parseFloat(win.style.top) || 64;
        if (curTop > maxTop) win.style.top = `${maxTop}px`;
        const maxLeft = Math.max(8, window.innerWidth - win.offsetWidth - 8);
        const curLeft = parseFloat(win.style.left) || 420;
        if (curLeft > maxLeft) win.style.left = `${maxLeft}px`;
      }
      win.focus({ preventScroll: true });
      if (!over && mode !== '2p' && turn === 2 && !thinking) scheduleCpu(380);
    }

    function onClose() {
      gen++;
      clearTimers();
      thinking = false;
      renderBoard();
      syncHud();
    }

    resetGame();
    return { onOpen, onClose };
  })();
});
