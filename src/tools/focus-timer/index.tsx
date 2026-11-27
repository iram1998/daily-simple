import {useCallback, useEffect, useRef, useState} from 'react';
import {Bell, Flag, Pause, Play, RotateCcw, Save, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {SegmentedTabs} from '../../components/ui/Primitives';

interface FocusPresetPayload {
  name: string;
  focusMinutes: number;
  breakMinutes: number;
}

function playLocalBeep() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.28);
    });
  } catch {
    // Ignore audio context block
  }
}

function sendBrowserNotification(title: string, body: string) {
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, {body});
  }
}

function formatMs(ms: number, showCentis = false): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safe % 1000) / 10);

  const base =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return showCentis ? `${base}.${String(centis).padStart(2, '0')}` : base;
}

export default function FocusTimerTool() {
  const tool = TOOL_MAP['focus-timer'];
  const {records: presets, addRecord: addPreset, deleteRecord: deletePreset} =
    useToolStorage<FocusPresetPayload>('focus-timer', 'preset');

  const [mode, setMode] = useState<'pomodoro' | 'interval' | 'stopwatch'>('pomodoro');
  const [focusMins, setFocusMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [intervalMins, setIntervalMins] = useState(15);
  const [intervalHits, setIntervalHits] = useState(0);

  const [isRunning, setIsRunning] = useState(false);
  const [displayMs, setDisplayMs] = useState(25 * 60 * 1000);
  const [laps, setLaps] = useState<number[]>([]);
  const [presetName, setPresetName] = useState('');

  const startTimeRef = useRef<number>(0);
  const baseMsRef = useRef<number>(25 * 60 * 1000);
  const originalTitleRef = useRef<string>(document.title);

  const resetTimer = useCallback(
    (nextMode = mode, nextPhase: 'focus' | 'break' = 'focus', fM = focusMins, bM = breakMins, iM = intervalMins) => {
      setIsRunning(false);
      setPhase(nextPhase);
      if (nextMode === 'pomodoro') {
        const ms = (nextPhase === 'focus' ? fM : bM) * 60 * 1000;
        baseMsRef.current = ms;
        setDisplayMs(ms);
      } else if (nextMode === 'interval') {
        const ms = iM * 60 * 1000;
        baseMsRef.current = ms;
        setDisplayMs(ms);
        setIntervalHits(0);
      } else {
        baseMsRef.current = 0;
        setDisplayMs(0);
        setLaps([]);
      }
      document.title = originalTitleRef.current;
    },
    [mode, focusMins, breakMins, intervalMins],
  );

  useEffect(() => {
    const savedTitle = originalTitleRef.current;
    return () => {
      document.title = savedTitle;
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    startTimeRef.current = Date.now();

    const tick = window.setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;

      if (mode === 'stopwatch') {
        const total = baseMsRef.current + elapsed;
        setDisplayMs(total);
        document.title = `${formatMs(total)} · Stopwatch`;
        return;
      }

      const remaining = baseMsRef.current - elapsed;
      if (remaining <= 0) {
        playLocalBeep();
        if (mode === 'pomodoro') {
          const nextPhase = phase === 'focus' ? 'break' : 'focus';
          const msg =
            phase === 'focus'
              ? 'Sesi fokus selesai! Saatnya istirahat sejenak.'
              : 'Istirahat selesai! Kembali fokus.';
          toast.success(msg);
          sendBrowserNotification('Focus Timer', msg);
          const nextMs = (nextPhase === 'focus' ? focusMins : breakMins) * 60 * 1000;
          setPhase(nextPhase);
          baseMsRef.current = nextMs;
          startTimeRef.current = Date.now();
          setDisplayMs(nextMs);
        } else {
          // Interval repeating chime
          setIntervalHits((h) => h + 1);
          toast.info(`Pengingat interval ${intervalMins} menit!`);
          sendBrowserNotification('Pengingat Interval', `Sudah ${intervalMins} menit berlalu.`);
          const nextMs = intervalMins * 60 * 1000;
          baseMsRef.current = nextMs;
          startTimeRef.current = Date.now();
          setDisplayMs(nextMs);
        }
      } else {
        setDisplayMs(remaining);
        document.title = `${formatMs(remaining)} · ${
          mode === 'pomodoro' ? (phase === 'focus' ? 'Fokus' : 'Istirahat') : 'Interval'
        }`;
      }
    }, 100);

    return () => window.clearInterval(tick);
  }, [isRunning, mode, phase, focusMins, breakMins, intervalMins]);

  const handleToggleRun = () => {
    if (isRunning) {
      const elapsed = Date.now() - startTimeRef.current;
      baseMsRef.current =
        mode === 'stopwatch' ? baseMsRef.current + elapsed : Math.max(0, baseMsRef.current - elapsed);
      setIsRunning(false);
    } else {
      setIsRunning(true);
    }
  };

  const requestNotify = async () => {
    if (typeof Notification === 'undefined') {
      toast.error('Browser tidak mendukung Notification API');
      return;
    }
    const perm = await Notification.requestPermission();
    toast.success(perm === 'granted' ? 'Notifikasi browser diaktifkan' : 'Izin notifikasi ditolak');
  };

  const handleSavePreset = async () => {
    if (!presetName.trim()) {
      toast.error('Isi nama preset');
      return;
    }
    await addPreset({
      name: presetName.trim(),
      focusMinutes: focusMins,
      breakMinutes: breakMins,
    });
    setPresetName('');
    toast.success('Preset timer disimpan');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={requestNotify} className="min-h-[40px]">
            <Bell className="w-4 h-4" />
            <span>Izin Notifikasi</span>
          </Button>
        }
      />

      <SegmentedTabs
        value={mode}
        onChange={(m) => {
          setMode(m);
          resetTimer(m, 'focus', focusMins, breakMins, intervalMins);
        }}
        options={[
          {value: 'pomodoro', label: 'Pomodoro'},
          {value: 'interval', label: 'Interval Pengingat'},
          {value: 'stopwatch', label: 'Stopwatch (Lap)'},
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Clock Display */}
        <Card className="lg:col-span-7 p-8 flex flex-col items-center justify-center text-center space-y-6">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {mode === 'pomodoro'
              ? phase === 'focus'
                ? 'Sesi Fokus Aktif'
                : 'Sesi Istirahat'
              : mode === 'interval'
                ? `Pengingat Berulang · ${intervalHits}x berbunyi`
                : 'Stopwatch Presisi'}
          </div>

          <div className="text-6xl sm:text-7xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-100">
            {formatMs(displayMs, mode === 'stopwatch')}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" size="lg" onClick={handleToggleRun} className="min-w-[130px]">
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Jeda' : 'Mulai'}</span>
            </Button>
            {mode === 'stopwatch' && (
              <Button
                variant="secondary"
                size="lg"
                disabled={!isRunning}
                onClick={() => setLaps((prev) => [displayMs, ...prev])}
              >
                <Flag className="w-4 h-4" />
                <span>Catat Lap</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="lg"
              onClick={() => resetTimer(mode, 'focus', focusMins, breakMins, intervalMins)}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </Button>
          </div>
        </Card>

        {/* Configuration / Presets / Laps */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          {mode === 'pomodoro' && (
            <>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Pengaturan Pomodoro
              </h2>
              <div className="flex gap-2">
                <Button
                  variant={focusMins === 25 && breakMins === 5 ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFocusMins(25);
                    setBreakMins(5);
                    resetTimer('pomodoro', 'focus', 25, 5, intervalMins);
                  }}
                >
                  25 / 5 mnt
                </Button>
                <Button
                  variant={focusMins === 50 && breakMins === 10 ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFocusMins(50);
                    setBreakMins(10);
                    resetTimer('pomodoro', 'focus', 50, 10, intervalMins);
                  }}
                >
                  50 / 10 mnt
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Fokus (menit)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={180}
                    value={focusMins}
                    onChange={(e) => {
                      const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                      setFocusMins(v);
                      if (!isRunning) resetTimer('pomodoro', 'focus', v, breakMins, intervalMins);
                    }}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label>Istirahat (menit)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    value={breakMins}
                    onChange={(e) => {
                      const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                      setBreakMins(v);
                    }}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2.5">
                <Label>Simpan Preset Custom</Label>
                <div className="flex gap-2">
                  <Input
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Contoh: Deep Work 45/15"
                  />
                  <Button variant="secondary" onClick={handleSavePreset}>
                    <Save className="w-4 h-4" />
                  </Button>
                </div>
                {presets.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {presets.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFocusMins(p.payload.focusMinutes);
                            setBreakMins(p.payload.breakMinutes);
                            resetTimer(
                              'pomodoro',
                              'focus',
                              p.payload.focusMinutes,
                              p.payload.breakMinutes,
                              intervalMins,
                            );
                          }}
                          className="text-left font-medium hover:accent-text"
                        >
                          {p.payload.name} ({p.payload.focusMinutes}/{p.payload.breakMinutes}m)
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePreset(p.id)}
                          className="text-zinc-400 hover:text-rose-500"
                          aria-label="Hapus preset"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {mode === 'interval' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Pengingat Tiap N Menit
              </h2>
              <div>
                <Label>Durasi Interval (menit)</Label>
                <Input
                  type="number"
                  min={1}
                  max={240}
                  value={intervalMins}
                  onChange={(e) => {
                    const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                    setIntervalMins(v);
                    if (!isRunning) resetTimer('interval', 'focus', focusMins, breakMins, v);
                  }}
                  className="font-mono tabular-nums"
                />
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Cocok untuk pengingat minum air, peregangan tiap 30 menit, atau pengecekan berkala. Menggunakan suara sintesis Web Audio lokal.
              </p>
            </div>
          )}

          {mode === 'stopwatch' && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Catatan Lap ({laps.length})
              </h2>
              {laps.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Klik &ldquo;Catat Lap&rdquo; saat stopwatch berjalan untuk merekam waktu putaran.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-60 overflow-y-auto font-mono tabular-nums text-xs">
                  {laps.map((lapMs, idx) => (
                    <div key={idx} className="flex justify-between py-2">
                      <span className="text-zinc-500">Lap #{laps.length - idx}</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatMs(lapMs, true)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
