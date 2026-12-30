"""Check exact duplicates and flag lookalike tarot faces for visual review."""

import hashlib
import itertools
import math
import statistics
import subprocess
from pathlib import Path


ART_DIRECTORY = Path(__file__).resolve().parents[1] / "assets" / "tarot"
TEMPLATES = {"draw-back", "reading-back"}
COMPOSITION_SIZE = 32
FREQUENCIES = 8


def grayscale(path, width, height):
    return subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path),
        "-vf", f"scale={width}:{height}:flags=area,format=gray",
        "-frames:v", "1", "-f", "rawvideo", "-",
    ])


def composition_hash(path):
    samples = grayscale(path, COMPOSITION_SIZE, COMPOSITION_SIZE)
    cosine = [
        [math.cos(math.pi * (position + 0.5) * frequency / COMPOSITION_SIZE)
         for position in range(COMPOSITION_SIZE)]
        for frequency in range(FREQUENCIES)
    ]
    horizontal = [
        [sum(samples[y * COMPOSITION_SIZE + x] * curve[x] for x in range(COMPOSITION_SIZE))
         for curve in cosine]
        for y in range(COMPOSITION_SIZE)
    ]
    coefficients = [
        sum(horizontal[y][x] * curve[y] for y in range(COMPOSITION_SIZE))
        for curve in cosine for x in range(FREQUENCIES)
    ][1:]
    midpoint = statistics.median(coefficients)
    return sum(1 << index for index, value in enumerate(coefficients) if value > midpoint)


def edge_hash(path):
    samples = grayscale(path, 9, 8)
    return sum(1 << (8 * y + x) for y in range(8) for x in range(8)
               if samples[9 * y + x] < samples[9 * y + x + 1])


def main():
    files = sorted(path for path in ART_DIRECTORY.glob("*.webp") if path.stem not in TEMPLATES)
    signatures = {
        path.stem: (hashlib.sha256(path.read_bytes()).digest(), composition_hash(path), edge_hash(path))
        for path in files
    }
    duplicates = []
    review = []
    for (first, a), (second, b) in itertools.combinations(signatures.items(), 2):
        if a[0] == b[0]:
            duplicates.append(f"{first} and {second}")
            continue
        composition = bin(a[1] ^ b[1]).count("1")
        edges = bin(a[2] ^ b[2]).count("1")
        if composition <= 11 or edges <= 10:
            review.append((min(composition, edges), first, second, composition, edges))

    print(f"Checked {len(files)} tarot faces.")
    for pair in duplicates:
        print(f"Exact duplicate: {pair}")
    for _, first, second, composition, edges in sorted(review):
        print(f"Review side by side: {first} / {second} (composition {composition}/63, edges {edges}/64)")
    if not duplicates and not review:
        print("No exact duplicates or close hash matches.")
    return 1 if duplicates else 0


if __name__ == "__main__":
    raise SystemExit(main())
