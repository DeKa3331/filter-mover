// Nazwa hosta native messaging – musi się zgadzać z host/com.deka.filter_mover.json
const HOST = 'com.deka.filter_mover';

// Kliknięcie ikony rozszerzenia otwiera ustawienia
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.downloads.onChanged.addListener(async (delta) => {
  // Reagujemy tylko na moment zakończenia pobierania
  if (delta.state?.current !== 'complete') return;

  const [item] = await chrome.downloads.search({ id: delta.id });
  if (!item || !item.filename.toLowerCase().endsWith('.filter')) return;

  const s = await getSettings();
  if (!s.enabled) return;
  if (!s.dirPoe1 && !s.dirPoe2) {
    await logResult({ ok: false, error: 'Nie ustawiono żadnego folderu docelowego.' }, item.filename);
    return;
  }

  let res;
  try {
    // Host sam rozpoznaje grę (PoE1 / PoE2) po treści pliku i wybiera folder
    res = await chrome.runtime.sendNativeMessage(HOST, {
      action: 'transfer',
      src: item.filename,
      destDirs: { poe1: s.dirPoe1, poe2: s.dirPoe2 },
      unknown: s.unknown,
      move: s.mode === 'move',
    });
  } catch (e) {
    res = { ok: false, error: 'Brak połączenia z hostem: ' + e.message };
  }
  await logResult(res, item.filename);
});

async function getSettings() {
  const s = await chrome.storage.local.get(
    ['targetDir', 'dirPoe1', 'dirPoe2', 'unknown', 'mode', 'enabled']);
  return {
    dirPoe1: s.dirPoe1 ?? s.targetDir ?? '', // migracja z wersji 1.0 (jeden folder)
    dirPoe2: s.dirPoe2 ?? '',
    unknown: s.unknown ?? 'leave',
    mode: s.mode ?? 'move',
    enabled: s.enabled ?? true,
  };
}

async function logResult(res, src) {
  const entry = { time: new Date().toLocaleString('pl-PL'), src, ...res };
  const { history = [] } = await chrome.storage.local.get('history');
  history.unshift(entry);
  await chrome.storage.local.set({ history: history.slice(0, 20) });

  await chrome.action.setBadgeBackgroundColor({ color: res.ok ? '#2e7d32' : '#c62828' });
  await chrome.action.setBadgeText({ text: res.ok ? '✓' : '!' });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 8000);
}
