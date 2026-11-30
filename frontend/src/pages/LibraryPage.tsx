import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { origamiCraneFixture } from '../domain/fixtures/origami-crane';
import {
  buildPortablePackage,
  downloadPortableFile,
  importPortablePackage,
} from '../services/master/portable';
import {
  listDownloadedSkills,
  upsertDownloadedSkill,
  type StoredSkill,
} from '../services/persistence/db';
import { createPublicationConsent } from '../services/master/publication-consent';
import {
  publishSkillToFirestore,
  unpublishSkillFromFirestore,
} from '../services/firestore/skills-repository';
import { getFirebaseRuntime } from '../services/firebase/app';

export function LibraryPage() {
  const [skills, setSkills] = useState<StoredSkill[]>([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    await upsertDownloadedSkill(origamiCraneFixture, true);
    setSkills(await listDownloadedSkills());
  }

  useEffect(() => {
    void refresh();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) => s.title.toLowerCase().includes(q) || s.category.toLowerCase().includes(q),
    );
  }, [skills, query]);

  return (
    <div className="mx-auto max-w-4xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Skill Library</p>
        <h1 className="font-display mt-2 text-4xl">Local Skill Cards</h1>
        <p className="mt-3 muted max-w-2xl">
          Browse skills saved on this device. Community discovery lives under Community Library;
          this local library works without the backend.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-[220px] flex-1 rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2 text-sm"
          placeholder="Search by title or category"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search skills"
        />
        <label className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs cursor-pointer">
          Import portable JSON
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void file.text().then(async (raw) => {
                try {
                  await importPortablePackage(raw);
                  setMessage('Import succeeded (local only).');
                  await refresh();
                } catch (err) {
                  setMessage(err instanceof Error ? err.message : 'Import failed');
                }
              });
            }}
          />
        </label>
        <button
          type="button"
          className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs"
          onClick={() => {
            void (async () => {
              try {
                const res = await fetch('/qa-skill-ef0bc6d6.tot-skill.json');
                if (!res.ok) throw new Error(`QA portable fetch failed (${res.status})`);
                await importPortablePackage(await res.text());
                setMessage('QA portable imported (local only, labeled engineering test).');
                await refresh();
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'QA import failed');
              }
            })();
          }}
        >
          Load QA portable
        </button>
      </div>

      {message ? <p className="text-sm muted">{message}</p> : null}

      <div className="space-y-4">
        {filtered.map((skill) => (
          <article key={skill.id} className="panel rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl">{skill.title}</h2>
                <p className="mt-2 text-sm muted">{skill.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {skill.fixture ? (
                  <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs uppercase tracking-wide">
                    Fixture
                  </span>
                ) : null}
                {skill.localOnly ? (
                  <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs uppercase tracking-wide">
                    Local
                  </span>
                ) : null}
                <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs uppercase tracking-wide">
                  {skill.remotePublished ? 'Remote' : 'Not published remotely'}
                </span>
              </div>
            </div>
            <dl className="mt-4 grid gap-2 text-sm md:grid-cols-4">
              <div>
                <dt className="muted">Category</dt>
                <dd>{skill.category}</dd>
              </div>
              <div>
                <dt className="muted">Difficulty</dt>
                <dd>{skill.difficulty}</dd>
              </div>
              <div>
                <dt className="muted">Steps</dt>
                <dd>{skill.steps.length}</dd>
              </div>
              <div>
                <dt className="muted">Status</dt>
                <dd>
                  {skill.humanApprovedAt ? 'Human-approved' : skill.publicationStatus}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to={`/apprentice?skillId=${skill.id}`}
                className="rounded-xl bg-[var(--obsidian)] px-3 py-2 text-xs text-[var(--ivory)]"
              >
                Open in Apprentice Mode
              </Link>
              <button
                type="button"
                className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs"
                onClick={() => {
                  try {
                    if (!skill.humanApprovedAt && skill.publicationStatus === 'draft') {
                      setMessage('Export requires a human-approved Skill Card.');
                      return;
                    }
                    downloadPortableFile(buildPortablePackage(skill));
                    setMessage('Export downloaded.');
                  } catch (err) {
                    setMessage(err instanceof Error ? err.message : 'Export failed');
                  }
                }}
              >
                Export
              </button>
              {skill.humanApprovedAt && !skill.fixture && skill.remotePublished ? (
                <button
                  type="button"
                  disabled={busyId === skill.id}
                  className="rounded-xl border border-[var(--obsidian)] bg-[var(--ivory)] px-3 py-2 text-xs disabled:opacity-60"
                  onClick={() => {
                    void (async () => {
                      setBusyId(skill.id);
                      setMessage(null);
                      try {
                        await unpublishSkillFromFirestore(skill.id);
                        await upsertDownloadedSkill(
                          {
                            ...skill,
                            remotePublished: false,
                            publicationStatus:
                              skill.publicationStatus === 'published'
                                ? 'archived'
                                : skill.publicationStatus,
                          },
                          Boolean(skill.fixture),
                          false,
                        );
                        setMessage(
                          `Unpublished ${skill.id} from Community (versions retained).`,
                        );
                        await refresh();
                      } catch (err) {
                        setMessage(err instanceof Error ? err.message : 'Unpublish failed');
                      } finally {
                        setBusyId(null);
                      }
                    })();
                  }}
                >
                  Unpublish from Community
                </button>
              ) : null}
              {skill.humanApprovedAt && !skill.fixture ? (
                <>
                  <button
                    type="button"
                    disabled={busyId === skill.id || Boolean(skill.remotePublished)}
                    className="rounded-xl bg-[var(--obsidian)] px-3 py-2 text-xs text-[var(--ivory)] disabled:opacity-60"
                    onClick={() => {
                      void (async () => {
                        setBusyId(skill.id);
                        setMessage(null);
                        try {
                          const runtime = getFirebaseRuntime();
                          const uid =
                            runtime.status === 'ready'
                              ? runtime.auth.currentUser?.uid
                              : undefined;
                          if (!uid) {
                            throw new Error('Sign in via Settings before Community publication.');
                          }
                          const publishSkill = {
                            ...skill,
                            title: skill.title.startsWith('TOT QA TEST')
                              ? skill.title
                              : `TOT QA TEST — ${skill.title}`,
                            visibility: 'public' as const,
                            publicationStatus: 'in_review' as const,
                            description: `${skill.description}\n\n[ENGINEERING QA] Synthetic/operator-reviewed test skill — not independent human-expert validation.`,
                            // Strip private local asset keys before remote metadata publish.
                            steps: skill.steps.map((step) => ({
                              ...step,
                              correctExamples: step.correctExamples.map(
                                ({ localAssetKey: _omit, ...ex }) => ex,
                              ),
                              incorrectExamples: step.incorrectExamples.map(
                                ({ localAssetKey: _omit, ...ex }) => ex,
                              ),
                            })),
                          };
                          delete (publishSkill as { fixture?: boolean }).fixture;
                          delete (publishSkill as { localOnly?: boolean }).localOnly;
                          const previewPayload = {
                            skillId: publishSkill.id,
                            contentVersion: publishSkill.contentVersion,
                            title: publishSkill.title,
                            visibility: publishSkill.visibility,
                            photographsIncluded: false,
                            practiceDataIncluded: false,
                            consentSubject: 'skill_card_remote_publication',
                          };
                          const confirmed = window.confirm(
                            `Publication consent (separate from cloud synthesis).\n\nExact shareable payload:\n${JSON.stringify(previewPayload, null, 2)}\n\nAuthorize disposable QA publish to Firestore?`,
                          );
                          if (!confirmed) {
                            setMessage('Publication cancelled — consent not granted.');
                            return;
                          }
                          const consent = await createPublicationConsent({
                            skill: publishSkill,
                            authorId: uid,
                          });
                          const result = await publishSkillToFirestore({
                            skill: publishSkill,
                            publicationConsentId: consent.id,
                          });
                          await upsertDownloadedSkill(
                            {
                              ...publishSkill,
                              publicationStatus: 'published',
                              remotePublished: true,
                            },
                            false,
                            true,
                          );
                          setMessage(
                            `Published ${result.skillId} / ${result.versionId} (no private photos).`,
                          );
                          await refresh();
                        } catch (err) {
                          const code =
                            err && typeof err === 'object' && 'code' in err
                              ? String((err as { code: unknown }).code)
                              : '';
                          const msg = err instanceof Error ? err.message : 'Publication failed';
                          setMessage(code ? `${msg} [${code}]` : msg);
                        } finally {
                          setBusyId(null);
                        }
                      })();
                    }}
                  >
                    {skill.remotePublished ? 'Published to Community' : 'Publish to Community'}
                  </button>
                </>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
