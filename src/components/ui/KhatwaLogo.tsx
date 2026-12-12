export function KhatwaLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dimensions = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-9 w-9 rounded-xl';

  return (
    <div className={`flex items-center justify-center bg-indigo-600 text-white shadow-xs ${dimensions}`}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M4 18h5v-5h5v-5h6" />
      </svg>
    </div>
  );
}
