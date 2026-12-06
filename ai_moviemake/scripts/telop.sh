#!/bin/zsh
# テロップ焼き付け: 字幕ファイル(.srt)の文字を動画に焼き付ける
# 使い方: ./scripts/telop.sh 動画.mp4 [字幕.srt]
# 字幕ファイルを省略すると「動画と同じ名前の .srt」を使う。できあがりは「動画_テロップ.mp4」
set -euo pipefail

ROOT="${0:A:h:h}"

# ---- テロップの見た目（ここを書き換えると変わる）----
FONT="Noto Sans CJK JP"     # fonts/ フォルダに入れたフォントの名前
SIZE=18                     # 文字の大きさ（18 で、1080p の動画なら約68ピクセル）
COLOR="&H00FFFFFF"          # 文字の色。&H00 のあとに 青・緑・赤 の順で16進数（今は白）
OUTLINE_COLOR="&H00000000"  # ふちの色（今は黒）
OUTLINE=2                   # ふちの太さ
MARGIN=18                   # 画面の下からの距離
# ---------------------------------------------------

in="${1:?使い方: ./scripts/telop.sh 動画ファイル [字幕ファイル]}"
srt="${2:-${in:r}.srt}"
in_abs="${in:a}"
out="${in:a:r}_テロップ.mp4"
[[ -f "$in" ]] || { echo "動画が見つかりません: $in" >&2; exit 1; }
[[ -f "$srt" ]] || { echo "字幕ファイルが見つかりません: $srt（先に mojiokoshi.sh を実行）" >&2; exit 1; }

# ファイル名に記号や空白があると ffmpeg の字幕指定が壊れるので、作業用フォルダに単純な名前で置く
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$srt" "$tmp/sub.srt"
ln -s "$ROOT/fonts" "$tmp/fonts"

style="FontName=$FONT,Bold=1,FontSize=$SIZE,PrimaryColour=$COLOR,OutlineColour=$OUTLINE_COLOR,BorderStyle=1,Outline=$OUTLINE,Shadow=0,Alignment=2,MarginV=$MARGIN"

(cd "$tmp" && ffmpeg -hide_banner -loglevel error -stats -y -i "$in_abs" \
  -vf "subtitles=sub.srt:fontsdir=fonts:force_style='$style'" \
  -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k "$out")

echo "できました: $out"
