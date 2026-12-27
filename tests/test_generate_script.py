"""scripts/generate.py が、ノートブックのコードを1か所ずつColabへ送ることを検証する。"""
import importlib.util
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parent.parent / "scripts" / "generate.py"


@pytest.fixture
def gen():
    spec = importlib.util.spec_from_file_location("generate", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class FakeColab:
    """colabの呼び出しを記録し、downloadではファイルを作る。"""

    def __init__(self, fail_on=None, lost_connections=0):
        self.calls = []
        self.fail_on = fail_on
        self.lost_connections = lost_connections

    def __call__(self, *args, code=None, limit=None):
        self.calls.append((args, code))
        if args[0] == "exec" and self.lost_connections:
            assert limit, "切断されたcolabは終了しないので、時間を区切る"
            self.lost_connections -= 1
            raise subprocess.CalledProcessError(124, args)
        if args[0] == self.fail_on:
            raise subprocess.CalledProcessError(1, args)
        if args[0] == "download":
            Path(args[-1]).write_bytes(b"png")

    def commands(self):
        return [args[0] for args, _ in self.calls]


def test_setup_loads_model_without_generating(gen):
    code = gen.setup_code()
    assert "from_pretrained" in code
    assert "SPOTS = {" in code
    assert "SEEDS = " not in code


def test_spot_code_targets_the_given_spot_and_seeds(gen):
    code = gen.spot_code("cove", [2, 4])
    assert 'SPOT = "cove"' in code
    assert "SEEDS = [2, 4]" in code
    assert "lighthouse" not in code
    compile(code, "spot", "exec")


def test_each_spot_is_downloaded_before_the_next(gen, tmp_path):
    colab = FakeColab()
    gen.generate(["stairs", "cove"], [1, 2], tmp_path, colab)
    assert colab.commands() == [
        "new", "exec", "exec",
        "exec", "download", "download",
        "exec", "download", "download",
        "stop",
    ]
    assert sorted(p.name for p in tmp_path.iterdir()) == [
        "cove-1.png", "cove-2.png", "stairs-1.png", "stairs-2.png",
    ]


def test_already_downloaded_images_are_skipped(gen, tmp_path):
    for name in ["stairs-1.png", "stairs-2.png", "cove-1.png"]:
        (tmp_path / name).write_bytes(b"png")
    colab = FakeColab()
    gen.generate(["stairs", "cove"], [1, 2], tmp_path, colab)
    assert colab.commands() == ["new", "exec", "exec", "exec", "download", "stop"]
    assert "SEEDS = [2]" in colab.calls[3][1]


def test_no_gpu_is_taken_when_nothing_is_missing(gen, tmp_path):
    (tmp_path / "cove-1.png").write_bytes(b"png")
    colab = FakeColab()
    gen.generate(["cove"], [1], tmp_path, colab)
    assert colab.calls == []


@pytest.mark.parametrize("command", ["new", "exec", "download"])
def test_gpu_is_released_on_failure(gen, tmp_path, command):
    colab = FakeColab(fail_on=command)
    with pytest.raises(subprocess.CalledProcessError):
        gen.generate(["cove"], [1], tmp_path, colab)
    assert colab.commands()[-1] == "stop"


def test_colab_is_called_with_adc_login(gen, monkeypatch):
    called = []
    monkeypatch.setattr(gen.subprocess, "run", lambda cmd, **kw: called.append(cmd))
    gen.run_colab("sessions")
    assert called == [["colab", "--auth=adc", "sessions"]]


def test_first_connection_is_retried(gen, tmp_path):
    colab = FakeColab(lost_connections=2)
    gen.generate(["cove"], [1], tmp_path, colab)
    assert (tmp_path / "cove-1.png").exists()


def test_gives_up_when_connection_never_comes(gen, tmp_path):
    colab = FakeColab(lost_connections=99)
    with pytest.raises(subprocess.CalledProcessError):
        gen.generate(["cove"], [1], tmp_path, colab)
    assert colab.commands() == ["new", "exec", "exec", "exec", "stop"]


def test_limit_kills_the_whole_colab_process_group(gen, monkeypatch):
    called = []
    monkeypatch.setattr(gen.subprocess, "run", lambda cmd, **kw: called.append(cmd))
    gen.run_colab("sessions", limit=60)
    assert called == [["timeout", "-k", "5", "60", "colab", "--auth=adc", "sessions"]]


def test_seeds_can_be_chosen_from_the_command_line(gen, monkeypatch):
    called = []
    monkeypatch.setattr(gen, "generate", lambda *args: called.append(args))
    gen.main(["cove", "--seeds", "5", "6"])
    gen.main(["stairs", "plaza"])
    assert called == [
        (["cove"], [5, 6], gen.ROOT / "out"),
        (["stairs", "plaza"], [1, 2, 3, 4], gen.ROOT / "out"),
    ]
