#!/usr/bin/env python3
"""Validate original video assets, including manifest integrity and loop continuity.

Usage: python scripts/verify-hd-media.py [scene-id ...]
Requires ffprobe and ffmpeg. No network or Python packages required.
The perceptual metric is sampled, downscaled pixel difference; it is a
regression check, not a guarantee of subjective seamlessness on every display.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
import statistics
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "src/data/media-index.json"
SAMPLES = [0, 1, 24, 25, 120, 121, 240, 241, 360, 361, 478, 479]
FRAME_BYTES = 320 * 180 * 3


def call(*argv: str) -> bytes:
    return subprocess.check_output(argv, stderr=subprocess.PIPE)


def mae(a: bytes, b: bytes) -> float:
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def verify(scene_id: str, source: dict, duration: float) -> dict:
    path = ROOT / "public" / source["src"].lstrip("/")
    assert path.stat().st_size == source["bytes"], f"{path}: size mismatch"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == source["sha256"], f"{path}: hash mismatch"
    probe = json.loads(call(
        "ffprobe", "-v", "error", "-threads", "2", "-count_frames", "-show_streams", "-show_data",
        "-show_format", "-of", "json", str(path)
    ))
    streams = probe["streams"]
    assert len(streams) == 1 and streams[0]["codec_type"] == "video", f"{path}: unexpected audio or stream"
    stream = streams[0]
    expected_codec = "vp9" if path.suffix == ".webm" else "h264"
    assert stream["codec_name"] == expected_codec, f"{path}: codec mismatch"
    if expected_codec == "h264":
        avcc = re.search(r"00000000:\s+([0-9a-f]{4})\s+([0-9a-f]{4})", stream.get("extradata", ""), re.I)
        assert avcc and avcc[1].startswith("01"), f"{path}: missing avcC header"
        actual_codec = "avc1." + (avcc[1] + avcc[2])[2:].lower()
        assert actual_codec in source["type"], f"{path}: declared codec does not match {actual_codec}"
    else:
        actual_codec = "vp9"
        assert actual_codec in source["type"], f"{path}: declared codec mismatch"
    assert stream["width"] == 1920 and stream["height"] == 1080, f"{path}: not native 1080p"
    assert stream["avg_frame_rate"] == "24/1", f"{path}: frame rate mismatch"
    assert int(stream["nb_read_frames"]) == 480, f"{path}: frame count mismatch"
    assert abs(float(probe["format"]["duration"]) - duration) < 0.05, f"{path}: duration mismatch"

    select = "select=" + "+".join(f"eq(n\\,{n})" for n in SAMPLES)
    frames = call(
        "ffmpeg", "-v", "error", "-threads", "2", "-i", str(path),
        "-filter_threads", "1", "-vf", select + ",scale=320:180:flags=area",
        "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"
    )
    assert len(frames) == len(SAMPLES) * FRAME_BYTES, f"{path}: sampled decode failed"
    f = [frames[offset:offset+FRAME_BYTES] for offset in range(0, len(frames), FRAME_BYTES)]
    adjacent = [mae(f[i], f[i+1]) for i in range(0, len(f), 2)]
    seam = mae(f[-1], f[0])
    motion = max(mae(f[0], sample) for sample in f[1:-1])
    # Codec noise and slow-moving scenes can have tiny adjacent MAE. The
    # absolute floor allows small compression differences, and the relative
    # bound rejects a reset larger than normal sampled motion.
    assert motion > 0.05, f"{path}: no measurable motion"
    seam_limit = max(2.0, 4 * max(adjacent))
    assert seam <= seam_limit, f"{path}: loop seam {seam:.3f} exceeds {seam_limit:.3f}"
    return {
        "scene": scene_id, "codec": expected_codec, "codec_identifier": actual_codec, "width": 1920, "height": 1080,
        "frames": 480, "duration": round(float(probe["format"]["duration"]), 3),
        "bytes": source["bytes"], "sha256": source["sha256"],
        "adjacent_mae_median": round(statistics.median(adjacent), 4),
        "adjacent_mae_max": round(max(adjacent), 4), "loop_seam_mae": round(seam, 4),
        "sampled_motion_mae": round(motion, 4),
    }


def main() -> None:
    manifest = json.loads(MANIFEST.read_text())
    wanted = set(sys.argv[1:])
    reports = []
    for scene_id, entry in manifest.items():
        if wanted and scene_id not in wanted:
            continue
        for variant in entry.get("video", []):
            hd_sources = [s for s in variant["sources"] if s["quality"] == "1080p"]
            if not hd_sources:
                continue
            assert len(hd_sources) == 2, f"{scene_id}: both VP9 and H264 variants required"
            assert {Path(s["src"]).suffix for s in hd_sources} == {".webm", ".mp4"}
            for source in hd_sources:
                reports.append(verify(scene_id, source, float(variant["durationSec"])))
    assert reports, "No 1080p sources found"
    if wanted:
        assert {r["scene"] for r in reports} == wanted, "Scene(s) missing 1080p video"
    print(json.dumps(reports, indent=2))


if __name__ == "__main__":
    main()
