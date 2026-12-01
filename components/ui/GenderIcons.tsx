import React from 'react';

export function MaleIcon({ className = 'w-4 h-4', ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="4.5" r="3" />
      <path d="M16 9H8a2 2 0 0 0-2 2v6a1 1 0 0 0 2 0v-5h1v7a1 1 0 0 0 2 0v-4h2v4a1 1 0 0 0 2 0v-7h1v5a1 1 0 0 0 2 0v-6a2 2 0 0 0-2-2z" />
    </svg>
  );
}

export function FemaleIcon({ className = 'w-4 h-4', ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="4.5" r="3" />
      <path d="M15 9h-6a2 2 0 0 0-2 2l1.2 5.6a1 1 0 0 0 .98.8h1.02v3.6a1 1 0 0 0 2 0V17.4h1.02a1 1 0 0 0 .98-.8L17 11a2 2 0 0 0-2-2z" />
    </svg>
  );
}
