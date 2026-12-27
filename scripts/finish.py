"""images/ の絵のくすみを取り、見本として reference/ へ書き出す。

使い方: python scripts/finish.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent.parent
PAPER_WHITE = 250


def brighten(image):
    """紙の白が明るくなるまで全体を同じ倍率で持ち上げる。色合いは変えない。"""
    # 小さな光の点に引きずられないよう、明るい側の1%は無視する
    brightest = np.percentile(image.max(axis=2), 99)
    gain = max(1, PAPER_WHITE / brightest)
    return (image * gain).round().clip(0, 255).astype(np.uint8)


def export(source, target):
    target.mkdir(parents=True, exist_ok=True)
    for path in sorted(source.glob("*.png")):
        image = np.asarray(Image.open(path).convert("RGB"))
        Image.fromarray(brighten(image)).save(target / f"{path.stem}.webp", quality=90)


if __name__ == "__main__":
    export(ROOT / "images", ROOT / "reference")
