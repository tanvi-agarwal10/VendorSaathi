'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NotFound() {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <h1 className="text-6xl font-bold text-gray-300 mb-2">404</h1>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Page not found</h2>
        <p className="text-gray-600 mb-2">
          The route you requested does not exist or could not be found.
        </p>
        <p className="text-sm font-mono text-green-700 bg-green-50 rounded px-3 py-2 mb-6">
          Route: <strong>{pathname || '(unknown)'}</strong>
        </p>
        <Link
          href="/"
          className="inline-block px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
