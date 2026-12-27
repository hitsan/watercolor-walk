"""scripts/finish.py が、紙の白を明るくし、見本の画像を書き出すことを検証する。"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))
import finish


def painting(white):
    """上半分が紙の白、下半分が暗い赤の絵。"""
    image = np.zeros((20, 40, 3), dtype=np.uint8)
    image[:10] = white
    image[10:] = (80, 40, 20)
    return image


def test_dull_paper_becomes_bright():
    result = finish.brighten(painting((183, 183, 183)))
    assert (result[0, 0] >= 240).all()


def test_hue_is_kept():
    red = finish.brighten(painting((183, 183, 183)))[15, 0].astype(float)
    assert abs(red[0] / red[1] - 2) < 0.05 and abs(red[0] / red[2] - 4) < 0.1


def test_bright_painting_is_never_darkened():
    image = painting((255, 255, 255))
    assert (finish.brighten(image) == image).all()


def test_strong_color_is_not_clipped():
    # 夕焼けのように一番明るい所に色があるとき、飽和させて色を変えない
    sky = finish.brighten(painting((203, 160, 120)))[0, 0].astype(float)
    assert sky[0] <= 255 and abs(sky[0] / sky[2] - 203 / 120) < 0.05


def test_every_image_is_exported_as_webp(tmp_path):
    Image.fromarray(painting((183, 183, 183))).save(tmp_path / "harbor.png")
    finish.export(tmp_path, tmp_path / "reference")
    with Image.open(tmp_path / "reference" / "harbor.webp") as image:
        assert image.size == (40, 20)
