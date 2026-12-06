#!/bin/zsh
# 文字起こし: 動画（または音声）から字幕ファイル(.srt)を作る
# 使い方: ./scripts/mojiokoshi.sh 動画.mp4
# 動画と同じ場所に「動画.srt」ができる。聞き間違いはテキストエディタで直してから telop.sh へ。
set -euo pipefail

ROOT="${0:A:h:h}"
MODEL="$ROOT/models/ggml-large-v3-turbo.bin"

in="${1:?使い方: ./scripts/mojiokoshi.sh 動画ファイル}"
[[ -f "$in" ]] || { echo "ファイルが見つかりません: $in" >&2; exit 1; }
[[ -f "$MODEL" ]] || { echo "文字起こしのモデルがありません。先に ./setup.sh を実行してください" >&2; exit 1; }

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# whisper は 16kHz・モノラルの音声しか読めないので、先に変換する
ffmpeg -hide_banner -loglevel error -y -i "$in" -vn -ac 1 -ar 16000 -c:a pcm_s16le "$tmp/audio.wav"

# 一度「1トークンずつ時刻つき」で書き出し、kugiri.py で句読点ごとのテロップにまとめ直す
# MOJISU=16 のように指定すると、1つのテロップの最大文字数を変えられる（既定20）
whisper-cli -m "$MODEL" -l ja -f "$tmp/audio.wav" -osrt -of "$tmp/tokens" -ml 1 -np
python3 "$ROOT/scripts/kugiri.py" "$tmp/tokens.srt" "${in:a:r}.srt" "${MOJISU:-20}"

echo "できました: ${in:a:r}.srt"
