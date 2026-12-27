'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLoadingMark } from '@/components/BrandLoadingMark';

/** Brief branded intro shown once per browser session. */
export function BrandLoader({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('cha-loaded')) return;
      sessionStorage.setItem('cha-loaded', '1');
    } catch {
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1150);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-brand-blueDark"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          aria-hidden="true"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <BrandLoadingMark
              label={`Loading ${schoolName}`}
              size="lg"
              tone="on-dark"
              showText={false}
              logoSrc={logoUrl}
              className="cha-logo-loader--fast"
            />
            <div>
              <p className="font-heading text-xl font-bold text-white sm:text-2xl">{schoolName}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.3em] text-brand-gold">Creativity • Character • Excellence</p>
            </div>
            <div className="mt-1 h-1 w-40 overflow-hidden rounded-full bg-white/15">
              <motion.div
                className="h-full w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-orange"
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 1.15, ease: 'easeInOut' }}
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
