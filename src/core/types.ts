import type {ComponentType, LazyExoticComponent} from 'react';
import type {LucideIcon} from 'lucide-react';

export type ToolCategoryId =
  | 'finance'
  | 'productivity'
  | 'communication'
  | 'media'
  | 'converter'
  | 'utility';

export type AccentColor = 'indigo' | 'emerald' | 'amber' | 'rose';
export type ThemeMode = 'dark' | 'light';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  accentClass: string;
  iconColorClass: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category: ToolCategoryId;
  icon: LucideIcon;
  keywords: string[];
  path: string;
  component: LazyExoticComponent<ComponentType<Record<string, never>>>;
  widget?: LazyExoticComponent<ComponentType<Record<string, never>>>;
  hasPersistence: boolean;
  defaultPinned?: boolean;
}

export interface ToolRecord<T = unknown> {
  id: string;
  toolId: string;
  recordType: string;
  payload: T;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'daily-toolbox';
  version: number;
  exportedAt: string;
  preferences: Array<{key: string; value: unknown}>;
  toolRecords: ToolRecord<unknown>[];
}
