import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 mt-auto">
      <div className="container mx-auto px-4 text-center text-sm text-gray-600">
        Solution Powered by{' '}
        <a 
          href="https://snapnetsolutions.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 font-medium"
        >
          Snapnet Limited
        </a>
      </div>
    </footer>
  );
}