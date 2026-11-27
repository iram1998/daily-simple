import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight, Clock} from 'lucide-react';
import {Card} from '../../components/ui/Card';

function getGreeting(hour: number): string {
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 19) return 'Selamat Sore';
  return 'Selamat Malam';
}

function formatZoneTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function WorldClockWidget() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const greeting = getGreeting(now.getHours());
  const dateText = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const wib = formatZoneTime(now, 'Asia/Jakarta');
  const wita = formatZoneTime(now, 'Asia/Makassar');
  const wit = formatZoneTime(now, 'Asia/Jayapura');

  return (
    <Card className="p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{greeting}</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{dateText}</p>
        </div>
        <Link
          to="/tools/timezone-date"
          aria-label="Buka Timezone & Date Calculator"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      <div>
        <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-xs mb-1">
          <Clock className="w-3.5 h-3.5" />
          <span>WIB (Jakarta)</span>
        </div>
        <div className="text-3xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-100">
          {wib}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
        <div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">WITA</p>
          <p className="text-sm font-semibold font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
            {wita.slice(0, 5)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">WIT</p>
          <p className="text-sm font-semibold font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
            {wit.slice(0, 5)}
          </p>
        </div>
      </div>
    </Card>
  );
}
