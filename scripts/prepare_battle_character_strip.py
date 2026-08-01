#!/usr/bin/env python3
"""Convert a five-slot chroma-key character strip into 96px battle frames."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


def remove_magenta(image: Image.Image) -> Image.Image:
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            red, green, blue, alpha = pixels[x, y]
            distance = abs(red - 255) + green + abs(blue - 255)
            if distance < 70:
                pixels[x, y] = (red, green, blue, 0)
            elif red > 180 and blue > 180 and green < 130:
                pixels[x, y] = (red, green, blue, max(0, alpha - 180))
    return image


def crop_content(image: Image.Image) -> Image.Image:
    bbox = image.getchannel("A").getbbox()
    if bbox is None:
        raise ValueError("No sprite content found in strip slot.")
    return image.crop(bbox)


def compose_frame(content: Image.Image) -> Image.Image:
    max_width = 88
    max_height = 88
    scale = min(max_width / content.width, max_height / content.height)
    width = max(1, round(content.width * scale))
    height = max(1, round(content.height * scale))
    resized = content.resize((width, height), Image.Resampling.NEAREST)
    frame = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    frame.alpha_composite(resized, ((96 - width) // 2, 92 - height))
    return frame


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output-dir", required=True)
    args = parser.parse_args()

    strip = Image.open(args.input).convert("RGBA")
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    step = strip.width / 5

    for index in range(5):
        left = round(index * step)
        right = round((index + 1) * step)
        slot = strip.crop((left, 0, right, strip.height))
        frame = compose_frame(crop_content(remove_magenta(slot)))
        frame.save(output_dir / f"{index + 1:02d}.png")


if __name__ == "__main__":
    main()
