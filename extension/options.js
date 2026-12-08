const HOST = 'com.deka.filter_mover';
const $ = (id) => document.getElementById(id);
const GAME_LABEL = { poe1: 'PoE 1', poe2: 'PoE 2' };

function status(msg, ok = true) {
  $('status').textContent = msg;
  $('status').className = ok ? 'ok' : 'err';
}

async function send(msg) {
  try {
    return await chrome.runtime.sendNativeMessage(HOST, msg);
  } catch (e) {
    return { ok: false, error: 'Brak połączenia z hostem (' + e.message + '). Czy uruchomiłeś install.ps1?' };
  }
}

async function load() {
  const s = await chrome.storage.local.get(
    ['targetDir', 'dirPoe1', 'dirPoe2', 'unknown', 'mode', 'enabled']);
  $('dirPoe1').value = s.dirPoe1 ?? s.targetDir ?? ''; // migracja z wersji 1.0
  $('dirPoe2').value = s.dirPoe2 ?? '';
  $('u-' + (s.unknown ?? 'leave')).checked = true;
  $(s.mode ?? 'move').checked = true;
  $('enabled').checked = s.enabled ?? true;
  renderHistory();
}

async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get('history');
  $('history').innerHTML = '';
  if (!history.length) {
    $('history').innerHTML = '<tr><td class="muted">Brak operacji.</td></tr>';
    return;
  }
  for (const h of history) {
    const tr = document.createElement('tr');
    const t = document.createElement('td');
    t.textContent = h.time;
    const g = document.createElement('td');
    g.textContent = GAME_LABEL[h.game] || '?';
    const r = document.createElement('td');
    r.textContent = h.ok ? '✓ ' + h.dest : '✗ ' + h.src + ' — ' + h.error;
    r.className = h.ok ? 'ok' : 'err';
    tr.append(t, g, r);
    $('history').append(tr);
  }
}

document.querySelectorAll('.pick').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const input = $(btn.dataset.target);
    status('Otwieram okno wyboru folderu…');
    const res = await send({ action: 'pickFolder', initial: input.value });
    if (res.ok && res.path) {
      input.value = res.path;
      status('Wybrano folder – kliknij Zapisz.');
    } else if (res.ok) {
      status('Anulowano.');
    } else {
      status(res.error, false);
    }
  });
});

$('save').addEventListener('click', async () => {
  const dirPoe1 = $('dirPoe1').value.trim();
  const dirPoe2 = $('dirPoe2').value.trim();
  for (const [name, dir] of [['PoE 1', dirPoe1], ['PoE 2', dirPoe2]]) {
    if (!dir) continue;
    const res = await send({ action: 'checkDir', path: dir });
    if (!res.ok) return status(name + ': ' + res.error, false);
  }
  await chrome.storage.local.set({
    dirPoe1,
    dirPoe2,
    unknown: document.querySelector('input[name=unknown]:checked').value,
    mode: document.querySelector('input[name=mode]:checked').value,
    enabled: $('enabled').checked,
  });
  await chrome.storage.local.remove('targetDir');
  status('Zapisano.');
});

$('test').addEventListener('click', async () => {
  const res = await send({ action: 'ping' });
  res.ok ? status('Host działa (' + res.version + ').') : status(res.error, false);
});

chrome.storage.onChanged.addListener((c) => { if (c.history) renderHistory(); });
load();
