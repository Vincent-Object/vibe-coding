from pathlib import Path
import array, json, wave

bus = Path(__file__).resolve().parent.parent / "bus"
folder = bus / "quiz-voice"
clips = {}
for item in json.loads((folder / "lines.json").read_text(encoding="utf8")):
    path = folder / item["file"]
    with wave.open(str(path)) as source:
        samples = array.array("h", source.readframes(source.getnframes()))
        rate = source.getframerate()
    first = next(i for i, sample in enumerate(samples) if abs(sample) > 90)
    last = next(i for i, sample in enumerate(reversed(samples)) if abs(sample) > 90)
    data = samples[max(0, first-rate//12):len(samples)-last+rate//5]
    with wave.open(str(path), "wb") as dest:
        dest.setparams((1, 2, rate, 0, "NONE", ""))
        dest.writeframes(data.tobytes())
    clips[item["key"]] = item["file"]
(bus / "quiz-clips.js").write_text("const quizClips="+json.dumps(clips, ensure_ascii=False, indent=1)+"\n", encoding="utf8")
