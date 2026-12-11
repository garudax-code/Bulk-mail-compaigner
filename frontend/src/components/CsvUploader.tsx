import { useCallback, useRef, useState } from 'react';
import type { ParsedCsv } from '@shared/types';
import { api } from '../api/client';

type Props = {
  onParsed: (csv: ParsedCsv, file: File) => void;
  onError: (msg: string) => void;
};

export function CsvUploader({ onParsed, onError }: Props) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handle = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      onError('Please upload a .csv file');
      return;
    }
    setLoading(true);
    setFileName(file.name);
    
    try {
      const parsed = await api.uploadCsv(file);
      onParsed(parsed, file);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  }, [onError, onParsed]);

  return (
    <div className="card">
      <h2>1. Upload recipients</h2>
      <p>CSV with any columns. Email column is auto-detected.</p>
      <div
        className={`dropzone ${dragging ? 'active' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handle(f);
        }}
      >
        {loading ? (
          <p>Parsing {fileName}…</p>
        ) : fileName ? (
          <>
            <p><strong>{fileName}</strong> loaded</p>
            <small>Click or drop another file to replace</small>
          </>
        ) : (
          <>
            <p><strong>Drop CSV here</strong> or click to select</p>
            <small>Max 40MB · any columns · duplicates & invalid emails auto-filtered</small>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handle(f);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
