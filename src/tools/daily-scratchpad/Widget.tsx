import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight} from 'lucide-react';
import {useToolStorage} from '../../hooks/useToolStorage';
import {Card} from '../../components/ui/Card';
import {Textarea} from '../../components/ui/FormControls';
import {CopyButton} from '../../components/ui/Primitives';
import type {ScratchpadPayload} from './index';

export default function DailyScratchpadWidget() {
  const {records, isLoading, addRecord, updateRecord} = useToolStorage<ScratchpadPayload>(
    'daily-scratchpad',
    'note',
  );

  const primary = records[0];
  const [localText, setLocalText] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('saved');
  const timerRef = useRef<number | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (primary && !initializedRef.current) {
      setLocalText(primary.payload.content);
      initializedRef.current = true;
    }
  }, [primary]);

  const handleChange = (val: string) => {
    setLocalText(val);
    setStatus('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      if (primary) {
        await updateRecord(primary.id, {content: val});
      } else if (!isLoading) {
        await addRecord({title: 'Catatan Utama', content: val, mode: 'markdown'});
      }
      setStatus('saved');
    }, 300);
  };

  return (
    <Card className="p-5 h-full flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Mini Scratchpad
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {primary?.payload.title || 'Catatan Cepat'} ·{' '}
            {status === 'saving' ? 'Menyimpan...' : 'Auto-save aktif'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <CopyButton text={localText} label="Salin" size="sm" />
          <Link
            to="/tools/daily-scratchpad"
            aria-label="Buka Daily Scratchpad penuh"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <Textarea
        rows={4}
        value={localText}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Tampung teks, nomor rekening, atau ide cepat di sini..."
        className="font-mono text-xs leading-relaxed resize-none flex-1"
      />
    </Card>
  );
}
