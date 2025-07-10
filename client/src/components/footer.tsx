import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 mt-auto">
      <div className="container mx-auto px-4 text-center">
        <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
          <span>Powered by</span>
          <a 
            href="https://snapnetsolutions.com" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              className="text-blue-600"
              fill="currentColor"
            >
              {/* Snapnet Logo - Networking/connection theme */}
              <path d="M12 2L22 12L12 22L2 12L12 2Z" fill="#2563eb" opacity="0.8"/>
              <circle cx="6" cy="6" r="2" fill="#2563eb"/>
              <circle cx="18" cy="6" r="2" fill="#10b981"/>
              <circle cx="6" cy="18" r="2" fill="#10b981"/>
              <circle cx="18" cy="18" r="2" fill="#2563eb"/>
              <circle cx="12" cy="12" r="3" fill="#1e40af"/>
              <path d="M6 6L12 12M18 6L12 12M6 18L12 12M18 18L12 12" 
                    stroke="#ffffff" 
                    strokeWidth="1" 
                    opacity="0.7"/>
            </svg>
            <span>Snapnet Limited</span>
          </a>
        </div>
      </div>
    </footer>
  );
}