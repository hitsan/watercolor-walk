"""notebooks/generate.ipynb のうち、GPUなしで動く "lib" タグのセルを検証する。"""
import json
from pathlib import Path

import numpy as np
import pytest

NOTEBOOK = Path(__file__).parent.parent / "notebooks" / "generate.ipynb"


@pytest.fixture(scope="module")
def lib():
    cells = json.loads(NOTEBOOK.read_text())["cells"]
    ns = {}
    for cell in cells:
        if "lib" in cell["metadata"].get("tags", []):
            exec("".join(cell["source"]), ns)
    return ns


def test_spots_descend_from_hill_to_sea(lib):
    assert list(lib["SPOTS"]) == ["lighthouse", "stairs", "plaza", "market", "harbor", "cove"]


def test_every_prompt_has_trigger_style_and_scene(lib):
    for spot_id, scene in lib["SPOTS"].items():
        prompt = lib["build_prompt"](spot_id)
        assert "equirectangular 360 view" in prompt
        assert "watercolor" in prompt
        assert scene in prompt


@pytest.mark.parametrize(
    "yaw, pitch, row, col",
    [
        (0, 0, 100, 200),    # 正面は画像の中央
        (90, 0, 100, 300),   # 右は右へ1/4周
        (-90, 0, 100, 100),  # 左は左へ1/4周
        (0, 90, 0, None),    # 真上は上端
        (0, -90, 199, None), # 真下は下端
    ],
)
def test_look_centers_on_direction(lib, yaw, pitch, row, col):
    h, w = 200, 400
    rows, cols = np.mgrid[0:h, 0:w]
    pano = np.stack([rows, cols], axis=-1)
    view = lib["look"](pano, yaw=yaw, pitch=pitch, size=101)
    got_row, got_col = view[50, 50]
    assert abs(got_row - row) <= 1
    if col is not None:
        assert abs(got_col - col) <= 1


def test_look_back_spans_the_seam(lib):
    h, w = 200, 400
    cols = np.mgrid[0:h, 0:w][1][..., None]
    view = lib["look"](cols, yaw=180, pitch=0, size=101)[50, :, 0]
    assert view[0] > w / 2 and view[-1] < w / 2


def test_look_keeps_up_and_right_orientation(lib):
    h, w = 200, 400
    pano = np.stack(np.mgrid[0:h, 0:w], axis=-1)
    view = lib["look"](pano, yaw=0, pitch=0, size=101)
    assert view[0, 50, 0] < view[100, 50, 0]
    assert view[50, 0, 1] < view[50, 100, 1]


def test_cove_is_a_beach_with_the_town_far_away(lib):
    # 街の描写が強いと、砂浜ではなく街を見下ろす絵になる
    prompt = lib["build_prompt"]("cove")
    assert "sandy beach" in prompt
    assert lib["TOWN"] not in prompt
    assert lib["TOWN"] in lib["build_prompt"]("harbor")
