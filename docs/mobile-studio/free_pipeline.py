"""Local-only assembly of pre-rendered clips and English dialogue. No paid APIs."""
import argparse
import subprocess
from pathlib import Path

def run(*args):
    subprocess.run(args, check=True)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("video", type=Path)
    p.add_argument("audio", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--subtitles", type=Path)
    a = p.parse_args()
    for f in (a.video, a.audio, a.subtitles):
        if f is not None and not f.is_file():
            p.error(f"Missing input: {f}")
    if a.output.exists():
        p.error("Output already exists")
    a.output.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-n", "-i", str(a.video), "-i", str(a.audio)]
    if a.subtitles:
        cmd += ["-i", str(a.subtitles)]
    cmd += ["-map", "0:v:0", "-map", "1:a:0"]
    if a.subtitles:
        cmd += ["-map", "2:0", "-c:s", "mov_text"]
    cmd += ["-vf", "scale=3840:2160:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=3840:2160:(ow-iw)/2:(oh-ih)/2,setsar=1", "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-shortest", "-movflags", "+faststart", str(a.output)]
    run(*cmd)

if __name__ == "__main__":
    main()
