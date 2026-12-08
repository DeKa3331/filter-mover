"""Native messaging host dla rozszerzenia Filter Mover.

Przeglądarka uruchamia ten skrypt i rozmawia z nim przez stdin/stdout:
każda wiadomość to 4 bajty długości (little-endian) + JSON w UTF-8.
"""
import json
import os
import re
import shutil
import struct
import sys

VERSION = "1.1.0"


def read_message():
    raw_len = sys.stdin.buffer.read(4)
    if len(raw_len) < 4:
        return None
    length = struct.unpack("<I", raw_len)[0]
    return json.loads(sys.stdin.buffer.read(length).decode("utf-8"))


def send_message(obj):
    data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("<I", len(data)))
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


# Znaczniki treści na wypadek filtrów spoza FilterBlade (bez nagłówka NeverSinka)
POE2_MARKERS = ("Waystone", "Quarterstaves", "Crossbows", "Uncut Skill Gem", "Uncut Spirit Gem", "Foci")
POE1_MARKERS = ("Divination Card", "Heist", "Blueprint", "Contract")


def detect_game(path):
    """Zwraca 'poe1', 'poe2' albo None, jeśli nie da się rozpoznać."""
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        text = f.read()

    # 1) Nagłówek NeverSink / FilterBlade – najpewniejszy
    head = text[:5000]
    if re.search(r"for Path of Exile 2|game=Poe2", head, re.I):
        return "poe2"
    if re.search(r"for Path of Exile\b(?!\s*2)|game=Poe1", head, re.I):
        return "poe1"

    # 2) Klasy przedmiotów występujące tylko w jednej z gier
    p2 = sum(m in text for m in POE2_MARKERS)
    p1 = sum(m in text for m in POE1_MARKERS)
    if p2 > p1:
        return "poe2"
    if p1 > p2:
        return "poe1"
    return None


def transfer(msg):
    src = os.path.realpath(msg.get("src", ""))

    # Twarde ograniczenia – host obsługuje wyłącznie pliki .filter
    if not src.lower().endswith(".filter"):
        return {"ok": False, "error": "Odrzucono: to nie jest plik .filter."}
    if not os.path.isfile(src):
        return {"ok": False, "error": "Plik źródłowy nie istnieje."}

    game = detect_game(src) or msg.get("unknown")  # 'poe1' / 'poe2' / 'leave'
    if game not in ("poe1", "poe2"):
        return {"ok": False, "game": None,
                "error": "Nie rozpoznano gry – plik zostawiony w Pobranych."}

    dest_dir = (msg.get("destDirs") or {}).get(game, "")
    if not dest_dir:
        return {"ok": False, "game": game,
                "error": f"Nie ustawiono folderu dla {game.upper()} – plik zostawiony w Pobranych."}
    dest_dir = os.path.realpath(os.path.expandvars(dest_dir))
    if not os.path.isdir(dest_dir):
        return {"ok": False, "game": game, "error": f"Folder docelowy nie istnieje: {dest_dir}"}

    # "Filtr (1).filter" -> "Filtr.filter", żeby nadpisać starą wersję w grze
    name = re.sub(r" \(\d+\)(?=\.filter$)", "", os.path.basename(src), flags=re.I)
    dest = os.path.join(dest_dir, name)

    shutil.copy2(src, dest)  # nadpisuje istniejący plik
    if msg.get("move", True):
        os.remove(src)
    return {"ok": True, "game": game, "dest": dest}


def pick_folder(msg):
    import tkinter as tk
    from tkinter import filedialog

    initial = msg.get("initial") or os.path.join(
        os.path.expanduser("~"), "Documents", "My Games"
    )
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    path = filedialog.askdirectory(
        title="Wybierz folder na pliki .filter",
        initialdir=initial if os.path.isdir(initial) else os.path.expanduser("~"),
    )
    root.destroy()
    return {"ok": True, "path": os.path.normpath(path) if path else ""}


def handle(msg):
    action = msg.get("action")
    if action == "ping":
        return {"ok": True, "version": VERSION}
    if action == "transfer":
        return transfer(msg)
    if action == "pickFolder":
        return pick_folder(msg)
    if action == "checkDir":
        p = os.path.expandvars(msg.get("path", ""))
        if os.path.isdir(p):
            return {"ok": True}
        return {"ok": False, "error": f"Folder nie istnieje: {p}"}
    return {"ok": False, "error": f"Nieznana akcja: {action}"}


def main():
    msg = read_message()
    if msg is None:
        return
    try:
        send_message(handle(msg))
    except Exception as e:  # zwracamy błąd do rozszerzenia zamiast cicho padać
        send_message({"ok": False, "error": f"{type(e).__name__}: {e}"})


if __name__ == "__main__":
    main()
