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

VERSION = "1.0.0"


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


def transfer(msg):
    src = os.path.realpath(msg.get("src", ""))
    dest_dir = os.path.realpath(os.path.expandvars(msg.get("destDir", "")))

    # Twarde ograniczenia – host obsługuje wyłącznie pliki .filter
    if not src.lower().endswith(".filter"):
        return {"ok": False, "error": "Odrzucono: to nie jest plik .filter."}
    if not os.path.isfile(src):
        return {"ok": False, "error": "Plik źródłowy nie istnieje."}
    if not os.path.isdir(dest_dir):
        return {"ok": False, "error": f"Folder docelowy nie istnieje: {dest_dir}"}

    # "Filtr (1).filter" -> "Filtr.filter", żeby nadpisać starą wersję w grze
    name = re.sub(r" \(\d+\)(?=\.filter$)", "", os.path.basename(src), flags=re.I)
    dest = os.path.join(dest_dir, name)

    shutil.copy2(src, dest)  # nadpisuje istniejący plik
    if msg.get("move", True):
        os.remove(src)
    return {"ok": True, "dest": dest}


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
