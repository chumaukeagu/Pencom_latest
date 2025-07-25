import React from 'react';
import snapnetLogo from "@assets/Snapnet Logo_1752168836722.png";
import { useI18n } from "@/lib/i18n";

export default function Footer() {
  const { t } = useI18n();
  
  return (
    <footer className="bg-white border-t border-gray-200 py-4 mt-auto">
      <div className="container mx-auto px-4 text-center">
        <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
          <span>{t('footer.poweredBy', 'Powered by')}</span>
          <a 
            href="https://snapnetsolutions.com" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:opacity-80 transition-opacity"
          >
            <img 
              src={snapnetLogo} 
              alt="Snapnet" 
              className="h-6 object-contain"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}