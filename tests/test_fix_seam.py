"""scripts/fix_seam.py が、継ぎ目の周りだけを描き直すことを検証する。"""
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))
import fix_seam

H, W = 64, 2048


@pytest.fixture
def pano():
    return np.random.default_rng(0).integers(0, 256, (H, W, 3), dtype=np.uint8)


def test_center_seam_puts_both_edges_in_the_middle(pano):
    centered = fix_seam.center_seam(pano)
    assert (centered[:, W // 2] == pano[:, 0]).all()
    assert (centered[:, W // 2 - 1] == pano[:, -1]).all()


def test_merge_keeps_everything_away_from_the_seam(pano):
    merged = fix_seam.merge(pano, np.zeros_like(pano))
    half = fix_seam.HALF_WIDTH
    assert (merged[:, half:-half] == pano[:, half:-half]).all()


def test_merge_uses_only_the_repainted_image_at_the_seam(pano):
    repainted = np.full_like(pano, 7)
    merged = fix_seam.merge(pano, repainted)
    assert (merged[:, 0] == 7).all() and (merged[:, -1] == 7).all()


def test_merge_restores_the_original_direction(pano):
    assert (fix_seam.merge(pano, fix_seam.center_seam(pano)) == pano).all()


def test_mask_covers_every_blended_column():
    mask = np.asarray(fix_seam.repaint_mask((W, H)))
    assert (mask[:, fix_seam.blend_weight(W) > 0] == 255).all()
    assert mask[0, 0] == 0


class FakeColab:
    def __init__(self, fail_on=None):
        self.calls, self.fail_on = [], fail_on

    def __call__(self, *args, code=None, limit=None):
        self.calls.append((args, code))
        if args[0] == self.fail_on:
            raise subprocess.CalledProcessError(1, args)
        if args[0] == "download":
            Image.new("RGB", (W, H)).save(args[-1])

    def commands(self):
        return [args[0] for args, _ in self.calls]


@pytest.fixture
def image(tmp_path, pano):
    path = tmp_path / "harbor.png"
    Image.fromarray(pano).save(path)
    return path


def test_each_strength_is_saved_as_a_candidate(image, tmp_path):
    colab = FakeColab()
    fix_seam.fix([image], [0.5, 0.9], tmp_path / "seam", colab)
    assert colab.commands() == [
        "new", "exec", "exec",
        "upload", "upload", "exec", "download", "download",
        "stop",
    ]
    names = sorted(p.name for p in (tmp_path / "seam").glob("harbor-0*.png"))
    assert names == ["harbor-0.5.png", "harbor-0.9.png"]
    code = colab.calls[5][1]
    assert 'build_prompt("harbor")' in code
    compile(code, "seam", "exec")


def test_gpu_is_released_on_failure(image, tmp_path):
    colab = FakeColab(fail_on="upload")
    with pytest.raises(subprocess.CalledProcessError):
        fix_seam.fix([image], [0.5], tmp_path / "seam", colab)
    assert colab.commands()[-1] == "stop"
