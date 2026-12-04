#!/usr/bin/env python3
"""Génère les icônes PWA (PNG) sans dépendance externe : disque doré sur vert casino."""

import os
import struct
import zlib

GREEN = (11, 61, 46, 255)
GOLD = (240, 199, 94, 255)
WHITE = (245, 241, 230, 255)
RED = (192, 57, 43, 255)


def png_chunk(tag, data):
    payload = tag + data
    return struct.pack(">I", len(data)) + payload + struct.pack(">I", zlib.crc32(payload) & 0xFFFFFFFF)


def write_png(path, size, pixel_fn):
    rows = b""
    for y in range(size):
        rows += b"\x00"
        for x in range(size):
            rows += bytes(pixel_fn(x, y))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(png_chunk(b"IHDR", ihdr))
        f.write(png_chunk(b"IDAT", zlib.compress(rows, 9)))
        f.write(png_chunk(b"IEND", b""))


def icon_pixel_fn(size):
    center = size / 2
    disc_r = size * 0.42
    card_w, card_h = size * 0.26, size * 0.38

    def pixel(x, y):
        cx, cy = x + 0.5 - center, y + 0.5 - center
        dist = (cx * cx + cy * cy) ** 0.5
        if dist > disc_r:
            return GREEN
        in_card = abs(cx) <= card_w / 2 and abs(cy) <= card_h / 2
        if in_card:
            diamond = abs(cx) / (card_w * 0.32) + abs(cy) / (card_h * 0.30) <= 1
            if diamond:
                return RED
            return WHITE
        return GOLD

    return pixel


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    icons_dir = os.path.join(here, "..", "static", "icons")
    os.makedirs(icons_dir, exist_ok=True)
    for size in (192, 512):
        out = os.path.join(icons_dir, f"icon-{size}.png")
        write_png(out, size, icon_pixel_fn(size))
        print(f"OK {out}")


if __name__ == "__main__":
    main()
