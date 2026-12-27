"""notebooks/generate.ipynb のコードをColabへ1か所ずつ送り、絵をout/に取得する。

使い方: python scripts/generate.py stairs plaza market harbor cove
取得済みの絵は飛ばすので、途中で切れたら同じコマンドで再開できる。
"""
import argparse
import json
import re
import subprocess
import sys
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).parent.parent
NOTEBOOK = ROOT / "notebooks" / "generate.ipynb"
SESSION = "watercolor"
SEEDS = [1, 2, 3, 4]


def code_cells():
    cells = json.loads(NOTEBOOK.read_text())["cells"]
    return ["".join(c["source"]) for c in cells if c["cell_type"] == "code"]


def generation_index(cells):
    return next(i for i, c in enumerate(cells) if re.search(r"^SPOT = ", c, re.M))


def setup_code():
    cells = code_cells()
    return "\n\n".join(cells[: generation_index(cells)])


def spot_code(spot, seeds):
    cells = code_cells()
    code = cells[generation_index(cells)]
    code = re.sub(r"^SPOT = .*$", f'SPOT = "{spot}"', code, flags=re.M)
    return re.sub(r"^SEEDS = .*$", f"SEEDS = {seeds}", code, flags=re.M)


def run_colab(*args, code=None, limit=None):
    stdin = {"input": code} if code is not None else {"stdin": subprocess.DEVNULL}
    # colabは子プロセスで動くので、timeoutコマンドでまとめて止める
    prefix = ["timeout", "-k", "5", str(limit)] if limit else []
    subprocess.run([*prefix, "colab", "--auth=adc", *args], check=True, text=True, **stdin)


def wait_until_connected(colab, tries=3):
    """起動直後は接続が切れ、colabが終了せずに止まることがあるので、つながるまで試す。"""
    for left in reversed(range(tries)):
        try:
            return colab("exec", "-s", SESSION, code='print("接続できた")', limit=90)
        except subprocess.CalledProcessError:
            if not left:
                raise


@contextmanager
def model_session(colab):
    """T4を確保してモデルを読み込み、コードを送る関数を渡す。終わればGPUを解放する。"""

    def run(code):
        # 既定では30秒出力がないと失敗するので、待ち時間の上限をなくす
        colab("exec", "-s", SESSION, "--timeout", "0", code=code)

    try:
        colab("new", "-s", SESSION, "--gpu", "T4")
        wait_until_connected(colab)
        run(setup_code())
        yield run
    finally:
        colab("stop", "-s", SESSION)


def generate(spots, seeds, out, colab=run_colab):
    missing = {
        spot: [s for s in seeds if not (out / f"{spot}-{s}.png").exists()]
        for spot in spots
    }
    missing = {spot: rest for spot, rest in missing.items() if rest}
    if not missing:
        return

    out.mkdir(exist_ok=True)
    with model_session(colab) as run:
        for spot, rest in missing.items():
            run(spot_code(spot, rest))
            for seed in rest:
                name = f"{spot}-{seed}.png"
                colab("download", "-s", SESSION, f"/content/out/{name}", str(out / name))


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spots", nargs="+")
    parser.add_argument("--seeds", nargs="+", type=int, default=SEEDS)
    args = parser.parse_args(argv)
    generate(args.spots, args.seeds, ROOT / "out")


if __name__ == "__main__":
    main(sys.argv[1:])
