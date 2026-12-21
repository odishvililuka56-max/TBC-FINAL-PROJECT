import { useEffect, useRef, useState } from 'react';
import { Music2, Volume2, VolumeX } from 'lucide-react';
import './music-player.css';

const melody = [
  [659.25, 0.5], [659.25, 0.5], [659.25, 1],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1],
  [659.25, 0.5], [783.99, 0.5], [523.25, 0.5], [587.33, 0.5], [659.25, 2],
  [698.46, 0.5], [698.46, 0.5], [698.46, 0.5], [698.46, 0.5],
  [698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5],
  [659.25, 0.5], [587.33, 0.5], [587.33, 0.5], [659.25, 0.5], [587.33, 0.5], [783.99, 1.5],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1],
  [659.25, 0.5], [783.99, 0.5], [523.25, 0.5], [587.33, 0.5], [659.25, 2],
  [698.46, 0.5], [698.46, 0.5], [698.46, 0.5], [698.46, 0.5],
  [698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5],
  [783.99, 0.5], [783.99, 0.5], [698.46, 0.5], [587.33, 0.5], [523.25, 2],
];

const chords = [
  { bass: 130.81, notes: [130.81, 164.81, 196] },
  { bass: 130.81, notes: [130.81, 164.81, 196] },
  { bass: 174.61, notes: [174.61, 220, 261.63] },
  { bass: 130.81, notes: [130.81, 164.81, 196] },
  { bass: 98, notes: [98, 123.47, 146.83, 174.61] },
  { bass: 130.81, notes: [130.81, 164.81, 196] },
  { bass: 174.61, notes: [174.61, 220, 261.63] },
  { bass: 98, notes: [98, 123.47, 146.83, 174.61] },
];

const beatDuration = 60 / 112;

function registerOscillator(oscillator, oscillators) {
  oscillators.add(oscillator);
  oscillator.addEventListener('ended', () => oscillators.delete(oscillator), { once: true });
}

function playTone(context, output, oscillators, frequency, startAt, duration, volume, type = 'triangle') {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const endAt = startAt + duration;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.018);
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
  oscillator.connect(envelope);
  envelope.connect(output);
  registerOscillator(oscillator, oscillators);
  oscillator.start(startAt);
  oscillator.stop(endAt);
}

function playBell(context, output, oscillators, frequency, startAt, duration) {
  const envelope = context.createGain();
  const endAt = startAt + duration * 0.88;
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(0.28, startAt + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
  envelope.connect(output);

  [[1, 0.72], [2.4, 0.16]].forEach(([ratio, volume]) => {
    const oscillator = context.createOscillator();
    const partialGain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency * ratio, startAt);
    partialGain.gain.setValueAtTime(volume, startAt);
    oscillator.connect(partialGain);
    partialGain.connect(envelope);
    registerOscillator(oscillator, oscillators);
    oscillator.start(startAt);
    oscillator.stop(endAt);
  });
}

function scheduleArrangement(context, output, oscillators, startAt) {
  let beatPosition = 0;
  melody.forEach(([frequency, beats]) => {
    const noteStart = startAt + beatPosition * beatDuration;
    playBell(context, output, oscillators, frequency, noteStart, beats * beatDuration);
    beatPosition += beats;
  });

  const totalBeats = Math.ceil(beatPosition);
  for (let beat = 0; beat < totalBeats; beat += 1) {
    const bar = chords[Math.floor(beat / 4) % chords.length];
    const beatInBar = beat % 4;
    const beatStart = startAt + beat * beatDuration;

    if (beatInBar === 0 || beatInBar === 2) {
      playTone(context, output, oscillators, bar.bass, beatStart, beatDuration * 0.72, 0.34);
    } else {
      const chordStart = beatStart + beatDuration * 0.08;
      bar.notes.forEach(note => {
        playTone(context, output, oscillators, note, chordStart, beatDuration * 0.48, 0.1);
      });
    }
  }

  return beatPosition * beatDuration;
}

export default function MusicPlayer() {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const audioRef = useRef({ context: null, master: null, timer: null, playing: false, oscillators: new Set() });

  useEffect(() => () => {
    const audio = audioRef.current;
    audio.playing = false;
    window.clearTimeout(audio.timer);
    if (audio.context && audio.context.state !== 'closed') {
      audio.context.close();
    }
  }, []);

  const start = async () => {
    setError('');
    let { context, master } = audioRef.current;

    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        setError('ამ ბრაუზერში აუდიოს დაკვრა მიუწვდომელია.');
        return;
      }

      try {
        context = new AudioContextClass();
        master = context.createGain();
        master.gain.setValueAtTime(0.0001, context.currentTime);
        master.connect(context.destination);
        audioRef.current.context = context;
        audioRef.current.master = master;
      } catch {
        setError('მუსიკის ჩართვა ვერ მოხერხდა. სცადე ხელახლა.');
        return;
      }
    }

    try {
      await context.resume();
    } catch {
      setError('მუსიკის ჩართვა ვერ მოხერხდა. სცადე ხელახლა.');
      return;
    }

    if (audioRef.current.playing) return;

    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(Math.max(0.0001, volume * 0.12), context.currentTime, 0.1);
    audioRef.current.playing = true;

    let nextStartAt = context.currentTime + 0.06;
    const playLoop = () => {
      if (!audioRef.current.playing) return;

      const duration = scheduleArrangement(context, master, audioRef.current.oscillators, nextStartAt);
      nextStartAt += duration;
      audioRef.current.timer = window.setTimeout(
        playLoop,
        Math.max(50, (nextStartAt - context.currentTime - 0.08) * 1000),
      );
    };

    playLoop();
    setPlaying(true);
  };

  const stop = () => {
    const audio = audioRef.current;
    audio.playing = false;
    window.clearTimeout(audio.timer);
    if (audio.context && audio.master) {
      for (const oscillator of audio.oscillators) {
        oscillator.stop(audio.context.currentTime + 0.035);
      }
      audio.oscillators.clear();
      audio.master.gain.cancelScheduledValues(audio.context.currentTime);
      audio.master.gain.setTargetAtTime(0.0001, audio.context.currentTime, 0.04);
    }
    setPlaying(false);
  };

  const togglePlayback = () => {
    if (playing) stop();
    else void start();
  };

  const changeVolume = event => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    const { context, master } = audioRef.current;
    if (context && master && audioRef.current.playing) {
      master.gain.setTargetAtTime(Math.max(0.0001, nextVolume * 0.12), context.currentTime, 0.08);
    }
  };

  return (
    <aside className={`music-player${playing ? ' is-playing' : ''}${expanded ? ' is-expanded' : ''}`} aria-label="საახალწლო მუსიკის მართვა">
      <div className="music-player-top">
        <span className="music-player-icon"><Music2 size={19} /></span>
        <div className="music-player-title">
          <strong>Jingle Bells</strong>
          <small>{playing ? 'Swing / rockabilly • უკრავს' : 'საკუთარი საახალწლო არანჟირება'}</small>
        </div>
        <button
          type="button"
          className="music-toggle"
          onClick={togglePlayback}
          aria-pressed={playing}
          aria-label={playing ? 'მუსიკის გამორთვა' : 'მუსიკის ჩართვა'}
        >
          {playing ? <VolumeX size={17} /> : <Music2 size={17} />}
          <span>{playing ? 'გამორთვა' : 'ჩართვა'}</span>
        </button>
        <button
          type="button"
          className="music-expand"
          onClick={() => setExpanded(current => !current)}
          aria-expanded={expanded}
          aria-label={expanded ? 'ხმის კონტროლის დამალვა' : 'ხმის კონტროლის ჩვენება'}
        >
          {expanded ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </div>
      <label className="music-volume">
        <VolumeX size={15} aria-hidden="true" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={changeVolume}
          aria-label="მუსიკის ხმა"
        />
        <Volume2 size={16} aria-hidden="true" />
        <output>{Math.round(volume * 100)}%</output>
      </label>
      {error && <p className="music-error" role="status">{error}</p>}
    </aside>
  );
}
