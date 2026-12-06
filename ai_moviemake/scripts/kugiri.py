"""whisper が出した「1トークン1字幕」の .srt を、テロップ向けの .srt にまとめ直す。

使い方: python3 kugiri.py 入力.srt 出力.srt [1つのテロップの最大文字数(既定20)]
whisper の文字数区切り(-ml)は言葉の途中で切れるので、トークンごとの時刻を使って自前で区切る。
1文ずつまとめ、長い文は「、」や助詞の後ろで、なるべく同じ長さになるように分ける。
"""
import re
import sys

END = "。！？!?"
COMMA = "、，,"
PARTICLE = "はがをにでともへやのて"  # このあとなら区切っても言葉が割れにくい
GAP = 1.0  # これ以上(秒)の無音があれば区切る

CUE = re.compile(
    rb"(\d\d:\d\d:\d\d,\d\d\d) --> (\d\d:\d\d:\d\d,\d\d\d)\n(.*?)(?=\n+\d+\n\d\d:\d\d:\d\d,\d\d\d --> |\s*\Z)",
    re.S,
)


def to_sec(t):
    h, m, rest = t.split(":")
    s, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


def to_srt_time(x):
    ms = round(x * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def text_of(toks):
    # 漢字1文字が2トークンに割れることがあるので、バイトのまま繋いでから文字にする
    return b"".join(t[2] for t in toks).decode("utf-8", "ignore").strip()


def is_whole(toks):
    try:
        b"".join(t[2] for t in toks).decode("utf-8")
        return True
    except UnicodeDecodeError:
        return False


def split_sentence(toks, limit):
    total = len(text_of(toks))
    if total <= limit:
        return [toks]
    k = -(-total // limit)  # 何枚に分けるか(切り上げ)
    lengths = [len(text_of(toks[: j + 1])) for j in range(len(toks))]

    def cost(j, target):
        c = abs(lengths[j] - target)
        last = text_of(toks[: j + 1])[-1:]
        if not is_whole(toks[: j + 1]):
            return c + 1000
        if last in COMMA:
            return c - 3
        return c if last in PARTICLE else c + 8

    cuts, prev = [], -1
    for i in range(1, k):
        candidates = range(prev + 1, len(toks) - 1)
        if not candidates:
            break
        j = min(candidates, key=lambda j: cost(j, total * i / k))
        cuts.append(j)
        prev = j
    pieces, start = [], 0
    for j in cuts + [len(toks) - 1]:
        pieces.append(toks[start : j + 1])
        start = j + 1
    return pieces


def main():
    src, dst = sys.argv[1], sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 20
    raw = open(src, "rb").read().replace(b"\r\n", b"\n")

    cues, sentence = [], []

    def emit():
        for piece in split_sentence(sentence, limit) if sentence else []:
            text = text_of(piece).rstrip("。、，,")
            if text:
                cues.append((piece[0][0], piece[-1][1], text))

    for m in CUE.finditer(raw):
        s, e, tok = to_sec(m[1].decode()), to_sec(m[2].decode()), m[3].replace(b"\n", b"")
        if not tok.strip():
            continue
        if sentence and s - sentence[-1][1] > GAP:
            emit()
            sentence = []
        sentence.append((s, e, tok))
        text = text_of(sentence)
        if text[-1:] in END or len(text) >= limit * 4:
            emit()
            sentence = []
    emit()

    with open(dst, "w", encoding="utf-8") as f:
        for i, (s, e, text) in enumerate(cues, 1):
            f.write(f"{i}\n{to_srt_time(s)} --> {to_srt_time(e)}\n{text}\n\n")


if __name__ == "__main__":
    main()
