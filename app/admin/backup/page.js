'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileUp,
  FolderArchive,
  Loader2,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import JSZip from 'jszip';
import { downloadBackup, recordBackupCompletion } from './download';

const CONFIRMATION = 'RESTORE DATABASE';
const BATCH_SIZE = 100;

function formatTimestamp(value) {
  if (!value) return 'Never';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'medium'
  }).format(new Date(value));
}

function safeCollectionName(path) {
  const filename = path.split('/').pop() || '';
  return filename.replace(/\.json$/i, '');
}

export default function BackupPage() {
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [lastBackup, setLastBackup] = useState(null);
  const [lastBackupCollections, setLastBackupCollections] = useState([]);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [restoreFile, setRestoreFile] = useState(null);
  const [restoreCollections, setRestoreCollections] = useState({});
  const [restoreManifest, setRestoreManifest] = useState(null);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const fetchLastBackup = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/dashboard/backup/last?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not load backup history');
      setLastBackup(data.timestamp);
      setLastBackupCollections(data.collections || []);
    } catch (error) {
      console.error('History fetch failed', error);
      toast.error(error.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLastBackup();
  }, [fetchLastBackup]);

  const handleDownloadBackup = async () => {
    setLoading(true);
    setProgress(5);
    setStatus('Reading the latest database data...');
    const zip = new JSZip();

    try {
      const result = await downloadBackup((name, count, index, total) => {
        setStatus(`Reading ${name}: ${count} documents...`);
        setProgress(5 + Math.round((index / total) * 60));
      });

      const collections = Object.keys(result.files || {});
      const timestampLabel = result.timestamp
        .replace(/\.\d{3}Z$/, 'Z')
        .replace(/[:T]/g, '-')
        .replace('Z', '');
      const rootFolder = zip.folder(`DeviceDecode_Backup_${timestampLabel}`);

      rootFolder.file('manifest.json', JSON.stringify({
        formatVersion: result.formatVersion || 1,
        createdAt: result.timestamp,
        database: result.database,
        serialization: result.serialization || 'plain-json',
        collections: result.collectionStats || []
      }, null, 2));

      collections.forEach((collectionName, index) => {
        // Encode before JSZip splits large strings, so emoji surrogate pairs
        // cannot be split across its internal string chunks.
        rootFolder.file(`${collectionName}.json`, new TextEncoder().encode(JSON.stringify(result.files[collectionName], null, 2)));
        setProgress(Math.round(((index + 1) / collections.length) * 65) + 10);
        setStatus(`Adding ${collectionName} to the archive...`);
      });

      setStatus('Compressing the ZIP file...');
      const content = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        ({ percent }) => setProgress(75 + Math.round(percent / 4))
      );

      await recordBackupCompletion(result);
      const url = window.URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = `DeviceDecode_DB_${timestampLabel}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setLastBackup(result.timestamp);
      setLastBackupCollections(result.collectionStats || []);
      setProgress(100);
      setStatus('Backup downloaded.');
      toast.success('Latest database backup downloaded');
      await fetchLastBackup();
    } catch (error) {
      toast.error(`Backup failed: ${error.message}`);
    } finally {
      window.setTimeout(() => {
        setLoading(false);
        setProgress(0);
        setStatus('');
      }, 1200);
    }
  };

  const handleBackupFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setRestoreFile(null);
    setRestoreCollections({});
    setRestoreManifest(null);
    setConfirmation('');

    try {
      const parsed = {};
      let manifest = null;

      if (file.name.toLowerCase().endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const jsonFiles = Object.values(zip.files).filter(
          (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.json')
        );

        for (const entry of jsonFiles) {
          const value = JSON.parse(await entry.async('string'));
          const name = safeCollectionName(entry.name);
          if (name === 'manifest') manifest = value;
          else if (Array.isArray(value)) parsed[name] = value;
        }
      } else if (file.name.toLowerCase().endsWith('.json')) {
        const value = JSON.parse(await file.text());
        if (Array.isArray(value)) {
          parsed[safeCollectionName(file.name)] = value;
        } else if (value.files && typeof value.files === 'object') {
          Object.entries(value.files).forEach(([name, documents]) => {
            if (Array.isArray(documents)) parsed[name] = documents;
          });
        } else {
          throw new Error('JSON must contain a document array or a files object');
        }
      } else {
        throw new Error('Choose a DeviceDecode .zip or .json backup');
      }

      if (!Object.keys(parsed).length) throw new Error('No collection JSON files were found');
      setRestoreFile(file);
      setRestoreCollections(parsed);
      setRestoreManifest(manifest);
      toast.success('Backup validated. Review it before restoring.');
    } catch (error) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.error(`Invalid backup: ${error.message}`);
    }
  };

  const handleRestore = async () => {
    if (confirmation !== CONFIRMATION) return;
    setRestoreLoading(true);
    setProgress(0);

    const entries = Object.entries(restoreCollections);
    const totalDocuments = entries.reduce((sum, [, documents]) => sum + documents.length, 0);
    let restoredDocuments = 0;

    try {
      for (const [collection, documents] of entries) {
        for (let start = 0; start < documents.length; start += BATCH_SIZE) {
          const batch = documents.slice(start, start + BATCH_SIZE);
          setStatus(`Restoring ${collection} (${Math.min(start + batch.length, documents.length)}/${documents.length})...`);

          const response = await fetch('/api/dashboard/backup/restore', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              collection,
              documents: batch,
              confirmation: CONFIRMATION
            })
          });
          const result = await response.json();
          if (!response.ok || !result.success) {
            throw new Error(`${collection}: ${result.error || 'restore failed'}`);
          }
          restoredDocuments += batch.length;
          setProgress(totalDocuments ? Math.round((restoredDocuments / totalDocuments) * 100) : 100);
        }
      }

      toast.success(`${restoredDocuments.toLocaleString()} documents restored safely`);
      setConfirmation('');
    } catch (error) {
      toast.error(`Restore stopped: ${error.message}`);
    } finally {
      setRestoreLoading(false);
      setStatus('');
    }
  };

  const restoreStats = Object.entries(restoreCollections).map(([name, documents]) => ({
    name,
    count: documents.length
  }));
  const restoreTotal = restoreStats.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-900">
      <Toaster position="top-left" />

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Database Backup & Restore</h1>
        <p className="mt-1 text-slate-600">
          Download a complete portable backup, or safely merge a previous backup into the database.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <span className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <FolderArchive className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold">Full Database Backup</h2>
                <p className="mt-1 text-xs text-slate-500">MongoDB Extended JSON inside a ZIP archive</p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchLastBackup}
              disabled={historyLoading}
              aria-label="Refresh backup history"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${historyLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Last generated backup</p>
            <p className="mt-1 font-semibold">{historyLoading ? 'Checking…' : formatTimestamp(lastBackup)}</p>
          </div>

          {(loading || restoreLoading) && (
            <div className="mb-5">
              <div className="mb-2 flex justify-between gap-3 text-xs font-medium text-blue-700">
                <span className="truncate">{status}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadBackup}
            disabled={loading || restoreLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            {loading ? 'Preparing backup…' : 'Download Latest Backup'}
          </button>

          {lastBackupCollections.length > 0 && (
            <CollectionTable title="Collections in Last Backup" rows={lastBackupCollections} />
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex gap-3">
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <FileUp className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold">Upload & Restore Backup</h2>
              <p className="mt-1 text-xs text-slate-500">Accepts DeviceDecode ZIP and JSON backups</p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,.json,application/zip,application/json"
            onChange={handleBackupFile}
            disabled={restoreLoading}
            className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium"
          />

          <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Restore uses safe merge mode: matching document IDs are updated and missing documents are added. Existing documents absent from the backup are not deleted.
          </div>

          {restoreFile && (
            <>
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 font-semibold text-emerald-900">
                  <CheckCircle2 className="h-5 w-5" />
                  Backup ready to restore
                </div>
                <p className="mt-2 break-all text-xs text-emerald-800">{restoreFile.name}</p>
                {restoreManifest?.createdAt && (
                  <p className="mt-1 text-xs text-emerald-800">
                    Created {formatTimestamp(restoreManifest.createdAt)}
                  </p>
                )}
              </div>

              <CollectionTable title="Restore Preview" rows={restoreStats} />

              <label className="mt-5 block text-sm font-semibold" htmlFor="restore-confirmation">
                Type <span className="font-mono text-red-700">{CONFIRMATION}</span> to continue
              </label>
              <input
                id="restore-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={restoreLoading}
                autoComplete="off"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder={CONFIRMATION}
              />

              <button
                type="button"
                onClick={handleRestore}
                disabled={restoreLoading || loading || confirmation !== CONFIRMATION}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {restoreLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Database className="h-5 w-5" />}
                {restoreLoading ? 'Restoring…' : `Restore ${restoreTotal.toLocaleString()} Documents`}
              </button>
            </>
          )}
        </section>
      </div>

      <div className="mt-6 flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        Keep downloaded backups private. They may contain user information, settings, and other sensitive database content.
      </div>
    </div>
  );
}

function CollectionTable({ title, rows }) {
  const total = rows.reduce((sum, row) => sum + (Number(row.count) || 0), 0);

  return (
    <div className="mt-6">
      <h3 className="mb-2 flex items-center gap-2 font-semibold">
        <Database className="h-4 w-4 text-blue-600" />
        {title} ({rows.length})
      </h3>
      <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-100 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Collection</th>
              <th className="px-3 py-2 text-right font-medium">Documents</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t border-slate-100">
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2 text-right text-slate-600">{Number(row.count || 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 border-t border-slate-200 bg-white font-semibold">
            <tr>
              <td className="px-3 py-2">Total</td>
              <td className="px-3 py-2 text-right">{total.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
