import {
  ArrowLeftRight,
  CheckSquare,
  Image,
  MessageSquare,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {ToolCategoryId, ToolCategoryMeta} from './types';

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: 'finance',
    label: 'Keuangan & Hitung Cepat',
    shortLabel: 'Keuangan',
    description: 'Catat arus kas, kalkulator HPP, pecahan uang, split bill, dan bunga.',
    icon: Wallet,
    accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
    iconColorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'productivity',
    label: 'Produktivitas & Rutinitas',
    shortLabel: 'Produktivitas',
    description: 'Catatan cepat, checklist harian otomatis, timer fokus, dan prioritas.',
    icon: CheckSquare,
    accentClass: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
    iconColorClass: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'communication',
    label: 'Komunikasi & Pengolah Teks',
    shortLabel: 'Komunikasi',
    description: 'Kirim WA langsung, template pesan, pembersih teks, dan diff/JSON.',
    icon: MessageSquare,
    accentClass: 'text-sky-600 dark:text-sky-400 bg-sky-500/10',
    iconColorClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'media',
    label: 'Media, Dokumen & QR',
    shortLabel: 'Media & PDF',
    description: 'QR generator, kompresi gambar, nota/invoice PDF, dan penggabung PDF.',
    icon: Image,
    accentClass: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
    iconColorClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'converter',
    label: 'Waktu & Konverter Harian',
    shortLabel: 'Konverter',
    description: 'Konversi satuan, kalkulator zona waktu & tanggal, dan skala resep.',
    icon: ArrowLeftRight,
    accentClass: 'text-violet-600 dark:text-violet-400 bg-violet-500/10',
    iconColorClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'utility',
    label: 'Utilitas Teknis & Acak',
    shortLabel: 'Utilitas',
    description: 'Generator password, pengacak undian, pemilih warna WCAG, dan link vault.',
    icon: Wrench,
    accentClass: 'text-rose-600 dark:text-rose-400 bg-rose-500/10',
    iconColorClass: 'text-rose-600 dark:text-rose-400',
  },
];

export const CATEGORY_MAP: Record<ToolCategoryId, ToolCategoryMeta> = TOOL_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<ToolCategoryId, ToolCategoryMeta>,
);
