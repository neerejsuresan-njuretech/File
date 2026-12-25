# Records everything that is said in the game with open voices: every Malayalam line by a man and a woman, and the story in English.
import json, os, subprocess, wave, sys, io, collections
from concurrent.futures import ThreadPoolExecutor
from piper import PiperVoice, SynthesisConfig
import numpy as np
D = json.load(open('lines.json')); os.makedirs('out', exist_ok=True)
M = {'m': PiperVoice.load('m/ml_IN-arjun-medium.onnx'), 'f': PiperVoice.load('m/ml_IN-meera-medium.onnx')}; E = PiperVoice.load('m/en_GB-vctk-medium.onnx'); ids = json.load(open('m/en_GB-vctk-medium.onnx.json'))['speaker_id_map']
# who reads what: speaker, pitch, pace
CAST = {'narrator': ('p259', .96, 1.10), 'hero': ('p251', 1.0, 1.02), 'maya': ('p248', 1.0, 1.08), 'leena': ('p248', 1.0, 1.08), 'beena': ('p248', .93, .98), 'shibu': ('p251', 1.07, .96), 'kuri': ('p376', .88, 1.10),
        'bindhu': ('p248', .97, .96), 'rema': ('p248', 1.06, 1.02), 'thampi': ('p251', .88, 1.08), 'sulai': ('p376', 1.02, 1.04), 'pulikkal': ('p376', .82, 1.16)}
def pcm(v, t, **k):
    a = [c.audio_int16_array for c in v.synthesize(t, syn_config=SynthesisConfig(**k))]; x = np.concatenate(a).astype(np.float32) / 32768; e = np.where(np.abs(x) > .012)[0]
    return x[max(0, e[0] - 900):e[-1] + 2200] if len(e) else x[:0]
def shift(x, p):  # change the pitch and keep the pace
    if abs(p - 1) < .005: return x
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', '-', '-af', f'asetrate={int(22050 * p)},aresample=22050,atempo={1 / p:.4f}', '-f', 'f32le', '-'], input=x.tobytes(), capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32)
def save(x, name):
    r = np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) if np.any(np.abs(x) > .02) else 1; x = x * (.16 / r); x = np.tanh(x * 1.05) * .95; n = min(len(x) // 2, 200); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', f'out/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True); return len(x) / 22050
dur = {}; bad = []
for k, t in D['ml'].items():
    for g, v in M.items():
        x = pcm(v, t, noise_scale=.6, noise_w_scale=.5, length_scale=.92 if '!' in t else 1.0); s = save(x, g + k) if len(x) else 0; dur[g + k] = round(s, 2); cps = len(t) / s if s else 99
        if not 5 < cps < 32: bad.append((t, g, round(s, 2)))
for k, P in D['en'].items():
    X = []
    for who, t in P:
        sp, p, pace = CAST[who]; X += [shift(pcm(E, t, speaker_id=ids[sp], noise_scale=.5, noise_w_scale=.6, length_scale=pace), p), np.zeros(int(22050 * .32), np.float32)]
    dur['e' + k] = round(save(np.concatenate(X), 'e' + k), 2)
json.dump(sorted(dur), open('out/list.json', 'w'), separators=(',', ':'))
n = sum(os.path.getsize('out/' + f) for f in os.listdir('out')); print('RESULT files', len(dur), 'MB', round(n / 1e6, 1), 'minutes', round(sum(dur.values()) / 60, 1), 'odd', len(bad), bad[:12])
# listen back: does a speech recogniser hear the words that were meant?
from faster_whisper import WhisperModel
import re, difflib
W = WhisperModel('small', compute_type='int8'); norm = lambda s: re.sub(r'[^a-z ]', '', s.lower())
hear = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], capture_output=True).stdout, np.float32)
sc = []
for k, P in list(D['en'].items()):
    h = ' '.join(s.text for s in W.transcribe(hear(f'out/e{k}.mp3'), language='en')[0]); w = ' '.join(t for _, t in P); r = difflib.SequenceMatcher(None, norm(w).split(), norm(h).split()).ratio(); sc.append((round(r, 2), w[:60], h[:80]))
sc.sort(); print('RESULT english heard', round(sum(s[0] for s in sc) / len(sc), 3), sc[:4])
W = WhisperModel('large-v3', compute_type='int8'); sc = []; nm = lambda s: re.sub(r'[^\u0d00-\u0d7f]', '', s)
import random; random.seed(1)
for k, t in random.sample([x for x in D['ml'].items() if len(x[1]) > 18], 12):
    for g in 'mf':
        h = ' '.join(s.text for s in W.transcribe(hear(f'out/{g}{k}.mp3'), language='ml')[0]); sc.append((round(difflib.SequenceMatcher(None, nm(t), nm(h)).ratio(), 2), g, t, h[:60]))
print('RESULT malayalam heard', round(sum(s[0] for s in sc) / len(sc), 3)); [print('RESULT', s) for s in sorted(sc)]
