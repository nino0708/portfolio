"""キャラ表情シート（背景が透明、または白）から、表情ごとの透明 PNG を切り出す。

使い方: python3 scripts/chara_cut.py <シート画像> <出力フォルダ> 名前1 名前2 ...
  名前は左上から右へ、上の段→下の段の順（キャラの数と同じだけ並べる）

どの PNG も「体の重心の真下」が画像の下辺の真ん中に来るようにそろえるので、
表情を切り替えてもキャラの立ち位置がずれない。
"""
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

SMALL = 4  # まとまり探しは 1/4 に縮めた画像でやる（速さのため）


def background_mask(rgb: np.ndarray) -> np.ndarray:
    """外周からつながっている「白っぽくて色の薄い」部分を背景とする（目の白いハイライトは外とつながらないので残る）"""
    lo, hi = rgb.min(axis=2), rgb.max(axis=2)
    whitish = (lo > 215) & (hi - lo < 28)
    h, w = whitish.shape
    bg = np.zeros_like(whitish)
    q = deque((y, x) for y in range(h) for x in (0, w - 1) if whitish[y, x])
    q.extend((y, x) for x in range(w) for y in (0, h - 1) if whitish[y, x])
    for y, x in q:
        bg[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and whitish[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    return bg


def label(mask: np.ndarray) -> tuple[np.ndarray, int]:
    h, w = mask.shape
    lab = np.zeros(mask.shape, dtype=np.int32)
    n = 0
    for sy, sx in zip(*np.nonzero(mask)):
        if lab[sy, sx]:
            continue
        n += 1
        lab[sy, sx] = n
        q = deque([(sy, sx)])
        while q:
            y, x = q.popleft()
            for ny in (y - 1, y, y + 1):
                for nx in (x - 1, x, x + 1):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n
                        q.append((ny, nx))
    return lab, n


def main(sheet: str, out_dir: str, names: list[str]) -> None:
    img = Image.open(sheet).convert("RGBA")
    src_alpha = np.asarray(img)[:, :, 3]
    has_alpha = (src_alpha == 0).mean() > 0.1  # 最初から背景が透明なシート
    if has_alpha:
        fg = src_alpha > 128
        # 圧縮で 250 前後になった「ほぼ不透明」は不透明に、ごく薄いもやは消す
        alpha_all = np.where(src_alpha >= 240, 255, np.where(src_alpha < 24, 0, src_alpha)).astype(np.uint8)
    else:
        fg = ~background_mask(np.asarray(img)[:, :, :3].astype(np.int16))
        alpha_all = np.asarray(Image.fromarray(fg.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(0.7)))

    small = np.asarray(Image.fromarray(fg.astype(np.uint8) * 255).resize(
        (img.width // SMALL, img.height // SMALL), Image.BOX)) > 40
    lab, n = label(small)
    sizes = np.bincount(lab.ravel(), minlength=n + 1)
    sizes[0] = 0
    bodies = list(np.argsort(sizes)[::-1][: len(names)])
    if sizes[bodies[-1]] < 200:
        sys.exit(f"キャラが {len(names)} 体見つかりません（名前の数を確認してください）")

    centers = {b: np.argwhere(lab == b).mean(axis=0) for b in bodies}  # (y, x)
    rows = sorted(bodies, key=lambda b: centers[b][0])
    split = len(names) // 2 if len(names) > 5 else len(names)
    ordered = sorted(rows[:split], key=lambda b: centers[b][1]) + sorted(rows[split:], key=lambda b: centers[b][1])

    # 小さなまとまり（「！」やハート）は、いちばん近い体に付ける
    owner = np.zeros(n + 1, dtype=np.int32)
    for c in range(1, n + 1):
        if c in bodies:
            owner[c] = c
            continue
        cy, cx = np.argwhere(lab == c).mean(axis=0)
        owner[c] = min(bodies, key=lambda b: (centers[b][0] - cy) ** 2 + (centers[b][1] - cx) ** 2)
    full_owner = np.asarray(Image.fromarray(owner[lab].astype(np.uint8)).resize(img.size, Image.NEAREST))

    for name, body in zip(names, ordered):
        mine = fg & (full_owner == body)
        body_px = np.argwhere(mine & (np.asarray(Image.fromarray(lab == body).resize(img.size, Image.NEAREST))))
        cx = int(round(body_px[:, 1].mean()))
        bottom = int(body_px[:, 0].max()) + 2
        ys, xs = np.nonzero(mine)
        half = int(max(cx - xs.min(), xs.max() - cx)) + 4
        top = max(int(ys.min()) - 4, 0)
        rgba = np.asarray(img).copy()
        rgba[:, :, 3] = np.where(full_owner == body, alpha_all, 0)
        crop = Image.fromarray(rgba).crop((cx - half, top, cx + half, bottom))
        crop.save(f"{out_dir}/{name}.png")
        print(f"{name}\t{crop.width}x{crop.height}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
