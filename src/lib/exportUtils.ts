export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], {type: mime});
  downloadBlob(blob, filename);
}

export function downloadJSON(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  downloadText(json, filename, 'application/json;charset=utf-8');
}

export function escapeCSVCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCSV(headers: string[], rows: Array<Array<unknown>>, filename: string): void {
  const lines = [
    headers.map(escapeCSVCell).join(','),
    ...rows.map((row) => row.map(escapeCSVCell).join(',')),
  ];
  downloadText('\uFEFF' + lines.join('\n'), filename, 'text/csv;charset=utf-8');
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function jsonArrayToCSV(data: unknown): {headers: string[]; rows: Array<Array<unknown>>} {
  const list = Array.isArray(data) ? data : [data];
  if (list.length === 0) {
    return {headers: [], rows: []};
  }

  const flatten = (obj: unknown, prefix = ''): Record<string, unknown> => {
    if (obj === null || obj === undefined || typeof obj !== 'object' || Array.isArray(obj)) {
      return {[prefix || 'value']: Array.isArray(obj) ? JSON.stringify(obj) : obj};
    }
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        Object.assign(result, flatten(v, key));
      } else {
        result[key] = Array.isArray(v) ? JSON.stringify(v) : v;
      }
    }
    return result;
  };

  const flatRows = list.map((item) => flatten(item));
  const headerSet = new Set<string>();
  flatRows.forEach((row) => Object.keys(row).forEach((k) => headerSet.add(k)));
  const headers = Array.from(headerSet);
  const rows = flatRows.map((row) => headers.map((h) => row[h] ?? ''));
  return {headers, rows};
}
