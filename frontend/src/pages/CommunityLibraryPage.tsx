import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { skillSchema, type Skill } from '../domain/schemas';
import { EvidencePassportPanel } from '../features/skills/EvidencePassportPanel';
import {
  getPublishedSkillVersion,
  listPublishedSkillsFromFirestore,
  type PublishedSkillMeta,
} from '../services/firestore/skills-repository';
import { getFirebaseRuntime } from '../services/firebase/app';
import {
  getDownloadManifest,
  listDownloadedSkills,
  upsertDownloadManifest,
  upsertDownloadedSkill,
} from '../services/persistence/db';

type LoadState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; items: PublishedSkillMeta[] }
  | { status: 'unavailable'; reason: string }
  | { status: 'error'; message: string };

export function CommunityLibraryPage() {
  const [load, setLoad] = useState<LoadState>({ status: 'idle' });
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<PublishedSkillMeta | null>(null);
  const [detail, setDetail] = useState<Skill | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  async function refreshLocalDownloads() {
    const local = await listDownloadedSkills();
    setDownloadedIds(new Set(local.map((s) => s.id)));
  }

  async function refreshRemote() {
    setLoad({ status: 'loading' });
    const runtime = getFirebaseRuntime();
    if (runtime.status !== 'ready') {
      setLoad({
        status: 'unavailable',
        reason:
          runtime.status === 'not_configured'
            ? 'Firebase is not configured in this environment.'
            : runtime.message,
      });
      return;
    }
    try {
      const items = await listPublishedSkillsFromFirestore();
      setLoad({ status: 'ready', items });
    } catch (err) {
      setLoad({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Firestore discovery failed. Local Skill Library remains available.',
      });
    }
  }

  useEffect(() => {
    void refreshRemote();
    void refreshLocalDownloads();
  }, []);

  const categories = useMemo(() => {
    if (load.status !== 'ready') return [];
    return Array.from(new Set(load.items.map((i) => i.category).filter(Boolean))).sort();
  }, [load]);

  const filtered = useMemo(() => {
    if (load.status !== 'ready') return [];
    const q = query.trim().toLowerCase();
    return load.items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [load, query, category]);

  // Auto-inspect when exactly one published skill matches (QA / smoke convenience).
  useEffect(() => {
    if (filtered.length !== 1 || selected) return;
    void openSkill(filtered[0]!);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once per singleton filter result
  }, [filtered, selected]);

  async function openSkill(meta: PublishedSkillMeta) {
    setSelected(meta);
    setDetail(null);
    setDetailError(null);
    try {
      const versionId = `v${meta.contentVersion}`;
      const card = await getPublishedSkillVersion(meta.id, versionId);
      if (!card) {
        setDetailError(`Version ${versionId} was not found for this skill.`);
        return;
      }
      setDetail(skillSchema.parse(card));
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to load skill version.');
    }
  }

  async function downloadSelected() {
    if (!selected || !detail) return;
    setDownloading(true);
    setActionMessage(null);
    try {
      const parsed = skillSchema.parse(detail);
      await upsertDownloadedSkill(parsed, false, false);
      await upsertDownloadManifest({
        skillId: parsed.id,
        contentVersion: parsed.contentVersion,
        downloadedAt: new Date().toISOString(),
        offlineReady: true,
        assetsReady: true,
      });
      await refreshLocalDownloads();
      setActionMessage(`Downloaded “${parsed.title}” for offline practice.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Community Library</p>
        <h1 className="font-display mt-2 text-4xl">Published Skill Cards</h1>
        <p className="mt-3 muted max-w-2xl">
          Discover public metadata from Firestore, inspect versions, and download Skill Cards into
          local IndexedDB for offline Apprentice practice. Private photographs never sync.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-[220px] flex-1 rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2 text-sm"
          placeholder="Search title, description, or category"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search community skills"
        />
        <select
          className="rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2 text-sm"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => void refreshRemote()}
        >
          Refresh
        </button>
        <Link to="/library" className="text-sm underline-offset-2 hover:underline">
          My Library
        </Link>
      </div>

      {actionMessage ? <p className="text-sm muted">{actionMessage}</p> : null}

      {load.status === 'loading' || load.status === 'idle' ? (
        <p className="muted text-sm">Loading published skills…</p>
      ) : null}

      {load.status === 'unavailable' ? (
        <div className="panel rounded-2xl p-6 space-y-2">
          <p className="font-medium">Community discovery unavailable</p>
          <p className="text-sm muted">{load.reason}</p>
          <p className="text-sm muted">
            Local Skill Library and Apprentice Mode continue to work without Firestore.
          </p>
        </div>
      ) : null}

      {load.status === 'error' ? (
        <div className="panel rounded-2xl p-6 space-y-2">
          <p className="font-medium">Firestore request failed</p>
          <p className="text-sm muted">{load.message}</p>
          <p className="text-sm muted">
            This is expected if security rules are not deployed or the network is offline. Local
            library remains authoritative for practice.
          </p>
        </div>
      ) : null}

      {load.status === 'ready' && filtered.length === 0 ? (
        <p className="text-sm muted">
          No published public skills matched. Publish from Master Studio after signing in, or adjust
          filters.
        </p>
      ) : null}

      {load.status === 'ready' ? (
        <div className="space-y-4">
          {filtered.map((item) => {
            const offline = downloadedIds.has(item.id);
            return (
              <article key={item.id} className="panel rounded-2xl p-6 space-y-4">
                <button
                  type="button"
                  className="w-full text-left space-y-4"
                  onClick={() => void openSkill(item)}
                >
                  <div>
                    <h2 className="font-display text-3xl">{item.title}</h2>
                    <p className="mt-2 text-sm muted">{item.description}</p>
                    <p className="mt-2 text-xs muted">
                      {item.category} · v{item.contentVersion} · {item.publicationStatus}
                      {offline ? ' · offline ready' : ' · cloud only'}
                    </p>
                  </div>
                  <span className="inline-block rounded-xl bg-[var(--obsidian)] px-5 py-3 text-sm text-[var(--ivory)]">
                    Inspect version
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      ) : null}

      {selected ? (
        <section className="panel rounded-2xl p-6 space-y-4" aria-live="polite">
          <header>
            <h3 className="font-display text-2xl">{selected.title}</h3>
            <p className="text-sm muted mt-1">
              Version v{selected.contentVersion} · author {selected.authorId.slice(0, 8)}…
            </p>
          </header>
          {detailError ? <p className="text-sm text-red-800">{detailError}</p> : null}
          {!detail && !detailError ? (
            <p className="text-sm muted">Loading version document…</p>
          ) : null}
          {detail ? (
            <div className="space-y-3">
              <p className="text-sm">{detail.description}</p>
              <p className="text-xs muted">
                {detail.steps.length} steps · {detail.difficulty} · schema v{detail.schemaVersion}
              </p>
              <ul className="text-sm space-y-1">
                {detail.steps.map((step) => (
                  <li key={step.id}>
                    {step.order}. {step.title}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary text-sm"
                  disabled={downloading}
                  onClick={() => void downloadSelected()}
                >
                  {downloading ? 'Downloading…' : 'Download to device'}
                </button>
                <Link
                  to={`/apprentice?skillId=${encodeURIComponent(detail.id)}`}
                  className="btn-secondary text-sm"
                >
                  Practice
                </Link>
              </div>
              <EvidencePassportPanel skill={detail} publicSurface compact />
              <DownloadStatusHint skillId={detail.id} />
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function DownloadStatusHint({ skillId }: { skillId: string }) {
  const [hint, setHint] = useState<string>('Checking local download status…');
  useEffect(() => {
    void getDownloadManifest(skillId).then((m) => {
      if (!m) {
        setHint('Not downloaded yet — practice requires a local copy.');
        return;
      }
      setHint(
        `Downloaded ${m.downloadedAt} · content v${m.contentVersion} · offlineReady=${String(m.offlineReady)}`,
      );
    });
  }, [skillId]);
  return <p className="text-xs muted">{hint}</p>;
}
