"""Build the native Expo icon set from the generated Daymark source artwork."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets" / "images"
SOURCE = ASSETS / "icon-source.webp"
CREAM = (255, 247, 237)
AMBER = (245, 158, 11, 255)
AMBER_LIGHT = (245, 158, 11, 165)
ESPRESSO = (28, 25, 23, 255)
WHITE = (255, 255, 255, 255)
SCALE = 4
CANVAS = 1024


def build_mark(*, monochrome: bool = False) -> Image.Image:
    """Draw an adaptive-safe transparent version of the Daymark symbol."""
    size = CANVAS * SCALE
    center_x = size // 2
    center_y = int(size * 0.52)
    radius = int(size * 0.285)

    def capsule(mask_draw: ImageDraw.ImageDraw, p1, p2, width: int) -> None:
        start = (int(round(p1[0])), int(round(p1[1])))
        end = (int(round(p2[0])), int(round(p2[1])))
        mask_draw.line((start, end), fill=255, width=width)
        for x, y in (start, end):
            mask_draw.ellipse(
                (x - width // 2, y - width // 2, x + width // 2, y + width // 2),
                fill=255,
            )

    ray_mask = Image.new("L", (size, size), 0)
    ray_draw = ImageDraw.Draw(ray_mask)

    # Soft sun rays, kept inside Android's adaptive-icon safe area.
    for angle in (-150, -120, -90, -60, -30, 0):
        theta = math.radians(angle)
        inner = radius + int(size * 0.06)
        outer = radius + int(size * 0.135)
        x1 = center_x + math.cos(theta) * inner
        y1 = center_y + math.sin(theta) * inner
        x2 = center_x + math.cos(theta) * outer
        y2 = center_y + math.sin(theta) * outer
        capsule(ray_draw, (x1, y1), (x2, y2), int(size * 0.034))

    # Sun mask clipped by a shallow hand-drawn horizon.
    sun_mask = Image.new("L", (size, size), 0)
    sun_draw = ImageDraw.Draw(sun_mask)
    sun_box = (
        center_x - radius,
        center_y - radius,
        center_x + radius,
        center_y + radius,
    )
    sun_draw.ellipse(sun_box, fill=255)

    horizon_y = center_y + int(radius * 0.55)
    curve = int(radius * 0.2)
    left = center_x - radius - int(size * 0.02)
    right = center_x + radius + int(size * 0.02)
    cutout = [(left, size), (right, size)]
    steps = 80
    for step in range(steps + 1):
        x = right - (right - left) * step / steps
        normalized = (x - center_x) / radius
        y = horizon_y + curve * (normalized**2)
        cutout.append((int(round(x)), int(round(y))))
    horizon_cutout = Image.new("L", (size, size), 0)
    ImageDraw.Draw(horizon_cutout).polygon(cutout, fill=255)
    sun_mask = ImageChops.subtract(sun_mask, horizon_cutout)

    # A confident checkmark is a negative-space cutout on the sun.
    check = [
        (center_x - int(size * 0.115), center_y + int(size * 0.01)),
        (center_x - int(size * 0.035), center_y + int(size * 0.09)),
        (center_x + int(size * 0.165), center_y - int(size * 0.13)),
    ]
    check_width = int(size * 0.071)
    check_mask = Image.new("L", (size, size), 0)
    check_draw = ImageDraw.Draw(check_mask)
    capsule(check_draw, check[0], check[1], check_width)
    capsule(check_draw, check[1], check[2], check_width)
    sun_mask = ImageChops.subtract(sun_mask, check_mask)

    # Horizon stroke follows the same gentle curve and has rounded ends.
    arc_mask = Image.new("L", (size, size), 0)
    arc_draw = ImageDraw.Draw(arc_mask)
    arc_width = int(size * 0.042)
    arc_left = center_x - radius - int(size * 0.07)
    arc_right = center_x + radius + int(size * 0.07)
    arc_center_y = horizon_y + arc_width // 2 + int(size * 0.006)
    arc_points = []
    for step in range(101):
        x = arc_left + (arc_right - arc_left) * step / 100
        normalized = (x - center_x) / radius
        y = arc_center_y + curve * (normalized**2)
        arc_points.append((int(round(x)), int(round(y))))
    arc_draw.line(arc_points, fill=255, width=arc_width, joint="curve")
    for x, y in (arc_points[0], arc_points[-1]):
        arc_draw.ellipse(
            (x - arc_width // 2, y - arc_width // 2, x + arc_width // 2, y + arc_width // 2),
            fill=255,
        )

    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if monochrome:
        combined = ImageChops.lighter(ray_mask, sun_mask)
        combined = ImageChops.lighter(combined, arc_mask)
        white_layer = Image.new("RGBA", (size, size), WHITE)
        image.alpha_composite(Image.composite(white_layer, image, combined))
    else:
        image.alpha_composite(
            Image.composite(Image.new("RGBA", (size, size), AMBER_LIGHT), image, ray_mask)
        )
        image.alpha_composite(
            Image.composite(Image.new("RGBA", (size, size), AMBER), image, sun_mask)
        )
        image.alpha_composite(
            Image.composite(Image.new("RGBA", (size, size), ESPRESSO), image, arc_mask)
        )

    return image.resize((CANVAS, CANVAS), Image.Resampling.LANCZOS)


def main() -> None:
    source = Image.open(SOURCE).convert("RGB")
    source.resize((1024, 1024), Image.Resampling.LANCZOS).save(
        ASSETS / "icon.png", optimize=True
    )
    source.resize((64, 64), Image.Resampling.LANCZOS).save(
        ASSETS / "favicon.png", optimize=True
    )

    mark = build_mark()
    foreground = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    scaled_mark = mark.resize((860, 860), Image.Resampling.LANCZOS)
    foreground.alpha_composite(scaled_mark, (82, 82))
    foreground.save(ASSETS / "android-icon-foreground.png", optimize=True)

    background = Image.new("RGB", (1024, 1024), CREAM)
    background.save(ASSETS / "android-icon-background.png", optimize=True)

    monochrome = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    monochrome.alpha_composite(
        build_mark(monochrome=True).resize((860, 860), Image.Resampling.LANCZOS),
        (82, 82),
    )
    monochrome.save(ASSETS / "android-icon-monochrome.png", optimize=True)

    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    splash.alpha_composite(mark.resize((900, 900), Image.Resampling.LANCZOS), (62, 62))
    splash.save(ASSETS / "splash-icon.png", optimize=True)


if __name__ == "__main__":
    main()
