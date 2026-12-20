import React from 'react';
import { APP_CONFIG } from '../utils/appConfig';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { storeProfile, currentLicense } = useApp();
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="app-footer"
      className="w-full mt-10 pt-5 pb-6 border-t border-slate-200/80 text-slate-500 dark:border-slate-800 dark:text-slate-400"
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-center sm:text-left">
          <span className="font-semibold text-slate-800 dark:text-slate-100">{APP_CONFIG.brand}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span className="text-slate-600 dark:text-slate-300">{storeProfile?.name || APP_CONFIG.tagline}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden md:inline">·</span>
          <span className="text-slate-400 dark:text-slate-500 hidden md:inline">© {currentYear}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>v{APP_CONFIG.version}</span>
          {currentLicense && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span>{currentLicense.tier}</span>
            </>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
