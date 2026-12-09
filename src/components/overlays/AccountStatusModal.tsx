import { useEffect, useState } from 'react';
import { Database, ShieldCheck, X } from 'lucide-react';
import { appConfig } from '@/app/config/appConfig';
import { authProvider } from '@/services/auth/authProvider';
import { storageProvider } from '@/services/storage/storageProvider';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { AuthSession } from '@/types/services';

export function AccountStatusModal() {
  const isOpen = useExplorerStore((s) => s.isAccountOpen);
  const setAccountOpen = useExplorerStore((s) => s.setAccountOpen);
  const collection = useExplorerStore((s) => s.collection);
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    void authProvider.getSession().then(setSession);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setAccountOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local Persistence and Cloud Adapter Status"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E8E4DC]/16 bg-[#16191E] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E4DC]/12 pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
            Local Persistence & Backend Readiness
          </h2>
          <button
            type="button"
            aria-label="Close storage status"
            onClick={() => setAccountOpen(false)}
            className="rounded p-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-xs leading-relaxed text-[#A39E93]">
          <div className="rounded-md border border-[#E8E4DC]/12 bg-[#1E2229] p-4">
            <div className="flex items-center gap-2 font-medium text-[#E8E4DC]">
              <ShieldCheck className="h-4 w-4 text-[#C89B54]" aria-hidden="true" />
              <span>Session Mode: {session?.displayName ?? 'Local Museum Visitor'}</span>
            </div>
            <p className="mt-1.5">
              Provider: <span className="text-[#E8E4DC]">{authProvider.providerName}</span>. Cloud
              login is intentionally disabled in local-first mode so no backend account or API key
              is needed to explore. This local guest session is stored on your device and is not a
              server-authenticated cloud account.
            </p>
          </div>

          <div className="rounded-md border border-[#E8E4DC]/12 bg-[#1E2229] p-4">
            <div className="flex items-center gap-2 font-medium text-[#E8E4DC]">
              <Database className="h-4 w-4 text-[#3D6B59]" aria-hidden="true" />
              <span>Local IndexedDB & Preference Summary</span>
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[#757066]">Saved Species</dt>
                <dd className="font-mono-tabular text-sm text-[#E8E4DC]">
                  {collection.savedSpeciesIds.length}
                </dd>
              </div>
              <div>
                <dt className="text-[#757066]">Saved Fossils</dt>
                <dd className="font-mono-tabular text-sm text-[#E8E4DC]">
                  {collection.savedFossilIds.length}
                </dd>
              </div>
              <div>
                <dt className="text-[#757066]">Excavations Completed</dt>
                <dd className="font-mono-tabular text-sm text-[#E8E4DC]">
                  {collection.completedExcavationSiteIds.length} / 3
                </dd>
              </div>
              <div>
                <dt className="text-[#757066]">Storage Adapter</dt>
                <dd className="truncate text-[#E8E4DC]">{appConfig.storageProvider}</dd>
              </div>
            </dl>
          </div>

          <p>
            Active storage: <span className="text-[#E8E4DC]">{storageProvider.providerName}</span>.
            See <span className="font-mono-tabular text-[#E8E4DC]">README.md</span> and{' '}
            <span className="font-mono-tabular text-[#E8E4DC]">.env.example</span> to connect
            Supabase, Firebase, or an asset CDN later without changing UI components.
          </p>
        </div>
      </div>
    </div>
  );
}
