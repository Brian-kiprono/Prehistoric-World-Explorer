import { CheckCircle2, Compass, HelpCircle, Scale, ExternalLink } from 'lucide-react';
import { contentRepository } from '@/services/repositories/contentRepository';
import { isSafeAssetUrl } from '@/services/storage/storageProvider';
import type { EvidenceTier, MeasurementRange } from '@/types/species';

const EVIDENCE_LABELS: Record<EvidenceTier, { text: string; tone: string }> = {
  'direct-fossil-evidence': {
    text: 'Direct Fossil Evidence',
    tone: 'text-[#6EB594]',
  },
  'strong-scientific-inference': {
    text: 'Strong Scientific Inference',
    tone: 'text-[#89B4D8]',
  },
  'approximate-estimate': {
    text: 'Approximate Estimate',
    tone: 'text-[#C89B54]',
  },
  'interpretive-reconstruction': {
    text: 'Interpretive Reconstruction',
    tone: 'text-[#C98E6B]',
  },
};

export function EvidenceTierLabel({ tier }: { tier: EvidenceTier }) {
  const info = EVIDENCE_LABELS[tier];
  const Icon =
    tier === 'direct-fossil-evidence'
      ? CheckCircle2
      : tier === 'strong-scientific-inference'
        ? Compass
        : tier === 'approximate-estimate'
          ? Scale
          : HelpCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${info.tone}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{info.text}</span>
    </span>
  );
}

export function MeasurementRangeDisplay({
  label,
  range,
}: {
  label: string;
  range: MeasurementRange;
}) {
  const formatted =
    range.min === range.max
      ? `${range.min} ${range.unit}`
      : `${range.min.toLocaleString()}–${range.max.toLocaleString()} ${range.unit}`;

  return (
    <div className="border-t border-[#E8E4DC]/10 pt-3">
      <div className="text-xs text-[#A39E93]">{label}</div>
      <div className="font-mono-tabular mt-1 text-lg font-medium text-[#E8E4DC]">{formatted}</div>
      <p className="mt-1 text-xs leading-relaxed text-[#757066]">{range.notes}</p>
    </div>
  );
}

export function ReferenceList({ referenceIds }: { referenceIds: string[] }) {
  const refs = contentRepository.getReferencesByIds(referenceIds);
  if (refs.length === 0) return null;

  return (
    <div className="border-t border-[#E8E4DC]/12 pt-4">
      <h4 className="text-xs font-semibold tracking-wider text-[#A39E93]">
        Scientific References & Collections
      </h4>
      <ul className="mt-2.5 space-y-2">
        {refs.map((ref) => {
          const safeUrl = isSafeAssetUrl(ref.url) ? ref.url : undefined;
          return (
            <li key={ref.id} className="text-xs leading-relaxed text-[#A39E93]">
              <span className="text-[#E8E4DC]">{ref.authorOrInstitution}</span> ({ref.year}).{' '}
              <em>{ref.title}</em>. {ref.publicationOrCollection}.{' '}
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#C89B54] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#C89B54]"
                >
                  Source
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
