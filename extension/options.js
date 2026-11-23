const HOST = 'com.deka.filter_mover';
const $ = (id) => document.getElementById(id);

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
  const { targetDir = '', mode = 'move', enabled = true } =
    await chrome.storage.local.get(['targetDir', 'mode', 'enabled']);
  $('targetDir').value = targetDir;
  $(mode).checked = true;
  $('enabled').checked = enabled;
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
    const r = document.createElement('td');
    r.textContent = h.ok ? '✓ ' + h.dest : '✗ ' + h.src + ' — ' + h.error;
    r.className = h.ok ? 'ok' : 'err';
    tr.append(t, r);
    $('history').append(tr);
  }
}

$('pick').addEventListener('click', async () => {
  status('Otwieram okno wyboru folderu…');
  const res = await send({ action: 'pickFolder', initial: $('targetDir').value });
  if (res.ok && res.path) {
    $('targetDir').value = res.path;
    status('Wybrano folder – kliknij Zapisz.');
  } else if (res.ok) {
    status('Anulowano.');
  } else {
    status(res.error, false);
  }
});

$('save').addEventListener('click', async () => {
  const targetDir = $('targetDir').value.trim();
  const mode = document.querySelector('input[name=mode]:checked').value;
  const enabled = $('enabled').checked;
  if (targetDir) {
    const res = await send({ action: 'checkDir', path: targetDir });
    if (!res.ok) return status(res.error, false);
  }
  await chrome.storage.local.set({ targetDir, mode, enabled });
  status('Zapisano.');
});

$('test').addEventListener('click', async () => {
  const res = await send({ action: 'ping' });
  res.ok ? status('Host działa (' + res.version + ').') : status(res.error, false);
});

chrome.storage.onChanged.addListener((c) => { if (c.history) renderHistory(); });
load();
