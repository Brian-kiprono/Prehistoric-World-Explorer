import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { contentRepository } from '@/services/repositories/contentRepository';
import { ASSET_MANIFEST, isSafeAssetUrl } from '@/services/storage/storageProvider';
import { useExplorerStore } from '@/stores/useExplorerStore';

export function HelpAboutModal() {
  const isOpen = useExplorerStore((s) => s.isHelpOpen);
  const setHelpOpen = useExplorerStore((s) => s.setHelpOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setHelpOpen]);

  if (!isOpen) return null;

  const allRefs = contentRepository.getAllReferences();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Explorer Guide and Scientific Sources"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#E8E4DC]/16 bg-[#16191E] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E4DC]/12 pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
            Explorer Guide, Standards & Scientific Sources
          </h2>
          <button
            type="button"
            aria-label="Close guide"
            onClick={() => setHelpOpen(false)}
            className="rounded p-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6 text-sm leading-relaxed text-[#A39E93]">
          <section>
            <h3 className="text-xs font-semibold tracking-wider text-[#C89B54]">
              Navigation & Controls
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <strong className="text-[#E8E4DC]">Orbit Mode:</strong> Drag to rotate, scroll to
                zoom, click any prehistoric animal or museum exhibit plinth to inspect its profile.
              </li>
              <li>
                <strong className="text-[#E8E4DC]">Walk / Swim Mode:</strong> Use{' '}
                <span className="font-mono-tabular text-[#E8E4DC]">W A S D</span> or Arrow keys to
                move, drag mouse to look, <span className="font-mono-tabular text-[#E8E4DC]">Space</span>{' '}
                to hop, and <span className="font-mono-tabular text-[#E8E4DC]">E</span> to inspect
                nearby wildlife. Mobile devices display an on-screen joystick.
              </li>
              <li>
                <strong className="text-[#E8E4DC]">Specimen Inspector:</strong> Switch between
                Surface Reconstruction, Skeletal Osteology, and Exploded Anatomy views, or load a
                local <span className="font-mono-tabular">.glb / .gltf</span> file directly in-browser.
              </li>
            </ul>
          </section>

          <section className="border-t border-[#E8E4DC]/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#C89B54]">
              Scientific Integrity Policy
            </h3>
            <p className="mt-2 text-xs">
              Every profile distinguishes direct osteological or ichnological fossil evidence from
              biomechanical estimates and interpretive reconstructions (such as soft-tissue skin
              coloration). Paleogeographic maps are simplified educational reconstructions rather than
              exact GPS coordinates.
            </p>
          </section>

          <section className="border-t border-[#E8E4DC]/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#C89B54]">
              Asset & Model Licensing
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {ASSET_MANIFEST.map((asset) => (
                <li key={asset.id}>
                  <span className="text-[#E8E4DC]">{asset.label}</span> — {asset.license}
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-[#E8E4DC]/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#C89B54]">
              Primary Scientific References ({allRefs.length})
            </h3>
            <ul className="mt-2 space-y-2 text-xs">
              {allRefs.map((r) => (
                <li key={r.id}>
                  <span className="text-[#E8E4DC]">{r.authorOrInstitution}</span> ({r.year}).{' '}
                  <em>{r.title}</em>.{' '}
                  {isSafeAssetUrl(r.url) && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#C89B54] hover:underline"
                    >
                      Link <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
