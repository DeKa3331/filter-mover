# Filter Mover

Rozszerzenie do **Opery** (działa też w Chrome i Edge), które po pobraniu pliku `.filter`,
np. z [FilterBlade](https://www.filterblade.xyz/), automatycznie przenosi go do wybranego
folderu. Rozszerzenie samo rozpoznaje, czy filtr jest do **Path of Exile 1**, czy do **Path of Exile 2**,
i wrzuca go do właściwego folderu gry. Nie trzeba już ręcznie przerzucać pliku z Pobranych.

## Jak to działa

```
FilterBlade ──► plik .filter w Pobranych
                     │
                     ▼
   rozszerzenie (chrome.downloads.onChanged)
                     │  native messaging
                     ▼
   host/filter_mover.py ──► przenosi / kopiuje do wybranego folderu
```

Rozszerzenie przeglądarki nie może zapisywać plików poza folderem Pobrane, więc samym
przenoszeniem zajmuje się mały skrypt w Pythonie, tzw. *native messaging host*.
Przeglądarka uruchamia go tylko na czas jednej operacji.

## Wymagania

- Windows 10/11
- Opera / Opera GX (albo Chrome, Edge)
- [Python 3](https://www.python.org/downloads/). Przy instalacji zaznacz **„Add python.exe to PATH”**.

## Instalacja

### 1. Pobierz projekt

Pobierz repozytorium (**Code → Download ZIP**) albo sklonuj je:

```
git clone https://github.com/DeKa3331/filter-mover.git
```

Umieść folder w **stałym miejscu**, np. `C:\Tools\filter-mover`.
Instalator zapisuje ścieżkę do skryptu, więc po przeniesieniu folderu trzeba powtórzyć kroki 2–3.

### 2. Wczytaj rozszerzenie

1. Otwórz `opera://extensions` (w Chrome: `chrome://extensions`).
2. Włącz **Tryb programisty** (prawy górny róg).
3. Kliknij **Załaduj rozpakowane** i wskaż folder **`extension`**, nie główny folder projektu.
   Wybrany folder musi zawierać bezpośrednio plik `manifest.json`.
4. Otwórz szczegóły rozszerzenia i skopiuj **Identyfikator (ID)**, np. `bemjjfhmdnaifepfngaihfbgeldmdibj`.

> Błąd *„Brak pliku manifestu lub nie można go odczytać”* oznacza, że wskazano zły folder.
> Wybierz podfolder `extension`.

### 3. Zarejestruj hosta

1. W Eksploratorze wejdź do folderu **`host`**.
2. Kliknij w pasek adresu, wpisz `powershell` i naciśnij Enter. PowerShell otworzy się w tym folderze.
3. Uruchom polecenie, podstawiając swoje ID:

   ```
   powershell -ExecutionPolicy Bypass -File install.ps1 -ExtensionId TWOJE_ID
   ```

   Powinien pojawić się komunikat `Zarejestrowano com.deka.filter_mover -> ...`.

4. Sprawdź, czy Python działa: `python --version`.

### 4. Skonfiguruj

1. **Zrestartuj przeglądarkę całkowicie**, także proces w zasobniku systemowym.
2. Kliknij ikonę rozszerzenia i kliknij **Test połączenia z hostem**. Powinien pojawić się
   komunikat *„Host działa”*.
3. Przy **PoE 1** kliknij **Wybierz…** i wskaż `Dokumenty\My Games\Path of Exile`.
4. Przy **PoE 2** kliknij **Wybierz…** i wskaż `Dokumenty\My Games\Path of Exile 2`.
   Jeśli ten folder jeszcze nie istnieje, uruchom raz PoE2 albo utwórz go w oknie wyboru.
   Folder dla gry, w którą nie grasz, możesz zostawić pusty.
5. Wybierz, co zrobić z plikiem, którego gry nie da się rozpoznać (domyślnie **zostaw w Pobranych**).
6. Wybierz tryb: **Przenieś** (plik znika z Pobranych) albo **Kopiuj**.
7. Kliknij **Zapisz**.

Od teraz każdy pobrany plik `.filter` trafia automatycznie do wybranego folderu.
Na ikonie rozszerzenia pojawi się zielony ✓ (sukces) albo czerwony ! (błąd).
Historia operacji jest widoczna w ustawieniach.

## Rozpoznawanie PoE 1 / PoE 2

Host czyta pobrany plik i sprawdza po kolei:

1. **Nagłówek FilterBlade / NeverSink.** `for Path of Exile 2` albo `game=Poe2` oznacza PoE 2,
   a `for Path of Exile` albo `game=Poe1` oznacza PoE 1. Działa dla każdego filtra z FilterBlade.
2. **Klasy przedmiotów** (dla filtrów bez tego nagłówka). Tylko w PoE 2 występują
   `Waystone`, `Quarterstaves`, `Crossbows`, `Uncut Skill Gem`, `Foci`.
   Tylko w PoE 1 występują `Divination Card`, `Heist`, `Blueprint`, `Contract`.
3. Gdy żadna metoda nie da wyniku, plik zostaje w Pobranych (albo trafi do folderu wybranego w ustawieniach).

## Funkcje

- Automatyczne przenoszenie albo kopiowanie pobranych plików `.filter`.
- Osobne foldery dla PoE 1 i PoE 2 oraz automatyczne rozpoznawanie gry.
- Wybór folderu w zwykłym oknie Windows.
- Duplikaty tworzone przez przeglądarkę (`Filtr (1).filter`) są zapisywane jako `Filtr.filter`
  i nadpisują starą wersję, więc gra od razu widzi aktualny filtr.
- Historia 20 ostatnich operacji.

## Bezpieczeństwo

- Host przyjmuje wiadomości **tylko od tego rozszerzenia** (`allowed_origins` w manifeście hosta).
- Host obsługuje **wyłącznie pliki `.filter`**, a inne pliki odrzuca.
- Rejestracja działa tylko dla bieżącego użytkownika (`HKCU`) i nie wymaga uprawnień administratora.
- Rozszerzenie nie ma dostępu do żadnych stron WWW, tylko do listy pobrań.

## Rozwiązywanie problemów

| Problem | Rozwiązanie |
|---|---|
| *Brak połączenia z hostem / Specified native messaging host not found* | Uruchom ponownie `install.ps1` z poprawnym ID i zrestartuj przeglądarkę. |
| *Native host has exited* | Python nie jest zainstalowany albo nie ma go w PATH. Sprawdź `python --version`. |
| ID rozszerzenia się zmieniło | Dzieje się tak po wczytaniu z innego folderu. Uruchom `install.ps1` z nowym ID. |
| *Nie rozpoznano gry* | Filtr nie ma nagłówka FilterBlade ani charakterystycznych klas przedmiotów. Ustaw w opcjach, do której gry go domyślnie wrzucać. |
| Plik nie jest przenoszony | Sprawdź, czy rozszerzenie jest **Włączone** i czy folder docelowy jest zapisany. |

## Aktualizacja

Pobierz nową wersję (`git pull` albo ZIP) do **tego samego folderu**. Potem kliknij ↻ przy
rozszerzeniu w `opera://extensions`. Ponowne uruchamianie `install.ps1` nie jest potrzebne.

## Deinstalacja

1. W folderze `host`: `powershell -ExecutionPolicy Bypass -File uninstall.ps1`.
2. Usuń rozszerzenie w `opera://extensions`.

## Struktura

```
extension/          rozszerzenie (Manifest V3)
  manifest.json
  background.js     nasłuchuje zakończonych pobrań
  options.html/js   ustawienia
host/               native messaging host
  filter_mover.py   przenosi pliki, okno wyboru folderu
  filter_mover.bat  uruchamia Pythona
  install.ps1       rejestruje hosta w rejestrze (HKCU)
  uninstall.ps1
```
