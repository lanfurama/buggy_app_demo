import React from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';

interface MobileFABProps {
  onClick: () => void;
  /** Hide when a modal is open */
  hidden?: boolean;
}

/**
 * Floating Action Button for quick ride creation on mobile.
 * Fixed bottom-right, only visible on screens < md breakpoint.
 */
const MobileFAB: React.FC<MobileFABProps> = ({ onClick, hidden }) => {
  const { t } = useTranslation();
  if (hidden) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="md:hidden fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center active:scale-95 touch-manipulation transition-transform"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label={t('rp_create_new_ride')}
    >
      <Plus size={28} strokeWidth={2.5} />
    </button>
  );
};

export default MobileFAB;
