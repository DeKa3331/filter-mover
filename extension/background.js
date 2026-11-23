// Nazwa hosta native messaging – musi się zgadzać z host/com.deka.filter_mover.json
const HOST = 'com.deka.filter_mover';

// Kliknięcie ikony rozszerzenia otwiera ustawienia
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.downloads.onChanged.addListener(async (delta) => {
  // Reagujemy tylko na moment zakończenia pobierania
  if (delta.state?.current !== 'complete') return;

  const [item] = await chrome.downloads.search({ id: delta.id });
  if (!item || !item.filename.toLowerCase().endsWith('.filter')) return;

  const { targetDir, mode = 'move', enabled = true } =
    await chrome.storage.local.get(['targetDir', 'mode', 'enabled']);
  if (!enabled) return;
  if (!targetDir) {
    await logResult({ ok: false, error: 'Nie ustawiono folderu docelowego.' }, item.filename);
    return;
  }

  let res;
  try {
    res = await chrome.runtime.sendNativeMessage(HOST, {
      action: 'transfer',
      src: item.filename,
      destDir: targetDir,
      move: mode === 'move',
    });
  } catch (e) {
    res = { ok: false, error: 'Brak połączenia z hostem: ' + e.message };
  }
  await logResult(res, item.filename);
});

async function logResult(res, src) {
  const entry = { time: new Date().toLocaleString('pl-PL'), src, ...res };
  const { history = [] } = await chrome.storage.local.get('history');
  history.unshift(entry);
  await chrome.storage.local.set({ history: history.slice(0, 20) });

  await chrome.action.setBadgeBackgroundColor({ color: res.ok ? '#2e7d32' : '#c62828' });
  await chrome.action.setBadgeText({ text: res.ok ? '✓' : '!' });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 8000);
}
