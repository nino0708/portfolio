#!/bin/zsh
# git に入れていない大きいファイル（文字起こしのモデル・フォント）と部品をそろえる。
# 別の Mac で使うときや、作り直すときに1回だけ実行する: ./setup.sh
set -euo pipefail
ROOT="${0:A:h}"
cd "$ROOT"

command -v ffmpeg >/dev/null || brew install ffmpeg
command -v whisper-cli >/dev/null || brew install whisper.cpp

# 名前・取得元・正しい中身の指紋(SHA-256)
fetch() {
  local dest="$1" url="$2" sha="$3"
  [[ -f "$dest" ]] && return
  echo "取得中: $dest"
  curl -L --fail -o "$dest.part" "$url"
  echo "$sha  $dest.part" | shasum -a 256 -c --quiet
  mv "$dest.part" "$dest"
}

mkdir -p models fonts
fetch models/ggml-large-v3-turbo.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin \
  1fc70f774d38eb169993ac391eea357ef47c88757ef72ee5943879b7e8e2bc69
fetch fonts/NotoSansCJKjp-Bold.otf \
  https://github.com/notofonts/noto-cjk/raw/main/Sans/OTF/Japanese/NotoSansCJKjp-Bold.otf \
  e53dcb0dcb2922e45d01aae1ebd2f382bb81d4229b18b6b883bd170678af1f76

(cd remotion && npm install --loglevel=error)
echo "準備できました"
