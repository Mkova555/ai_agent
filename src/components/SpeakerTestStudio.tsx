import React, { useEffect, useRef, useState } from 'react';
import { Download, Play, Square, Upload, Volume2 } from 'lucide-react';
import {
  encodeWav24Bit,
  SPEAKER_REFERENCE_TRACKS,
  synthesizeReferenceAudioBuffer,
  type SpeakerTrackId,
} from '../utils/speakerTestAudio';

export const SpeakerTestStudio: React.FC = () => {
  const [selectedId, setSelectedId] = useState<SpeakerTrackId>('classical');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [sampleRateLabel, setSampleRateLabel] = useState('48 kHz · 32-bit PCM');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customBufferRef = useRef<AudioBuffer | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const selectedTrack =
    SPEAKER_REFERENCE_TRACKS.find((t) => t.id === selectedId) ??
    SPEAKER_REFERENCE_TRACKS[0];

  const stopPlayback = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
        sourceRef.current.disconnect();
      } catch {
        // ignore if already stopped
      }
      sourceRef.current = null;
    }
    setIsPlaying(false);
    drawIdleGrid();
  };

  const drawIdleGrid = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(110, 134, 137, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 18);
    ctx.lineTo(w, h - 18);
    ctx.stroke();

    const labels = ['20 Hz', '100 Hz', '500 Hz', '1 kHz', '5 kHz', '16 kHz'];
    ctx.fillStyle = '#7f9497';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    labels.forEach((lbl, idx) => {
      const x = 16 + (idx / (labels.length - 1)) * (w - 64);
      ctx.fillText(lbl, x, h - 5);
    });
  };

  useEffect(() => {
    drawIdleGrid();
    return () => {
      stopPlayback();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume;
    }
  }, [volume]);

  const ensureAudioContext = async (): Promise<AudioContext> => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new AudioCtx({ latencyHint: 'playback' });
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    setSampleRateLabel(`${(audioCtxRef.current.sampleRate / 1000).toFixed(1)} kHz · 32-bit PCM`);
    return audioCtxRef.current;
  };

  const drawSpectrum = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barCount = 48;
    const gap = 3;
    const barW = (w - gap * (barCount - 1)) / barCount;

    for (let i = 0; i < barCount; i++) {
      // Logarithmic frequency bin sampling so bass-to-treble looks balanced
      const frac = i / (barCount - 1);
      const idx = Math.min(
        data.length - 1,
        Math.floor(Math.pow(frac, 1.8) * (data.length * 0.65))
      );
      const val = data[idx] / 255;
      const barH = Math.max(3, val * (h - 8));
      ctx.fillStyle = i < 12 ? '#0a4ec0' : i < 32 ? '#0e63e6' : '#4ca0ff';
      ctx.fillRect(i * (barW + gap), h - barH, barW, barH);
    }

    rafRef.current = requestAnimationFrame(drawSpectrum);
  };

  const playBuffer = async (buffer: AudioBuffer) => {
    stopPlayback();
    const ctx = await ensureAudioContext();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    src.connect(analyser);
    analyser.connect(gain);
    gain.connect(ctx.destination);

    sourceRef.current = src;
    gainRef.current = gain;
    analyserRef.current = analyser;

    src.start();
    setIsPlaying(true);
    drawSpectrum();
  };

  const handlePlaySelected = async (trackId: SpeakerTrackId) => {
    setErrorMsg(null);
    setSelectedId(trackId);
    setCustomFileName(null);
    try {
      const ctx = await ensureAudioContext();
      const buf = synthesizeReferenceAudioBuffer(ctx, trackId);
      await playBuffer(buf);
    } catch {
      setErrorMsg('Preglednik nije dopustio pokretanje zvuka.');
    }
  };

  const handleDownloadWav = async () => {
    const ctx = await ensureAudioContext();
    const buf =
      customFileName && customBufferRef.current
        ? customBufferRef.current
        : synthesizeReferenceAudioBuffer(ctx, selectedId);
    const wavBlob = encodeWav24Bit(buf);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `siduris-referenca-${selectedId}-24bit.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleUploadLossless = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const ctx = await ensureAudioContext();
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      customBufferRef.current = decoded;
      setCustomFileName(file.name);
      await playBuffer(decoded);
    } catch {
      setErrorMsg('Datoteka nije podržana u ovom pregledniku (preporuka: WAV ili FLAC).');
    }
  };

  return (
    <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
            IZVORNI NEKOMPRIMIRANI ZVUK · {sampleRateLabel}
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            Referentni studio za testiranje čistoće zvučnika
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Bez YouTube ili MP3 kompresije: svaka referenca generira se izravno u nekomprimiranom PCM-u kako bi odmah čuo izobličenja, rezonancije kutije, kvalitetu basa i visokih tonova.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={customInputRef}
            type="file"
            accept=".wav,.flac,.aiff,.aif,audio/wav,audio/flac,audio/x-flac"
            onChange={(e) => void handleUploadLossless(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => customInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Učitaj WAV / FLAC
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadWav()}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Preuzmi 24-bit WAV
          </button>
        </div>
      </div>

      {/* Genre / Reference Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {SPEAKER_REFERENCE_TRACKS.map((track) => {
          const active = !customFileName && selectedId === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => void handlePlaySelected(track.id)}
              className={`text-left p-3 rounded-xl border transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-blue-500'
              }`}
            >
              <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                {track.genre}
              </div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-0.5 line-clamp-2">
                {track.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Player & Live FFT Spectrum */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {isPlaying ? (
              <button
                type="button"
                onClick={stopPlayback}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-medium flex items-center gap-1.5 shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Zaustavi
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  customFileName && customBufferRef.current
                    ? void playBuffer(customBufferRef.current)
                    : void handlePlaySelected(selectedId)
                }
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 flex items-center gap-1.5 shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Reproduciraj referencu
              </button>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {customFileName ? `Lokalna snimka: ${customFileName}` : selectedTrack.title}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {customFileName
                  ? 'Nekomprimirana lokalna reprodukcija u stvarnom vremenu'
                  : selectedTrack.frequencyFocus}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Volume2 className="w-4 h-4 text-slate-500" />
            <label htmlFor="speaker-vol" className="sr-only">
              Glasnoća reference
            </label>
            <input
              id="speaker-vol"
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-24 accent-blue-600"
            />
            <span className="text-xs font-mono tabular-nums w-9 text-right text-slate-600 dark:text-slate-400">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={640}
          height={72}
          className="w-full h-[72px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        />

        {!customFileName && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                Znak dobrog, čistog zvučnika
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                {selectedTrack.goodSpeakerSign}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-semibold text-amber-700 dark:text-amber-400 mb-1">
                Znak lošeg zvučnika ili greške u kutiji
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                {selectedTrack.badSpeakerSign}
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}
      </div>
    </section>
  );
};
