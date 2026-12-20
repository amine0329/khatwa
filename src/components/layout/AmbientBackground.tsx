export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F7F8FC] dark:bg-[#0B0914] transition-colors duration-300"
    >
      {/* Light mode radial pastel washes */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          backgroundImage: [
            'radial-gradient(56% 48% at 14% 92%, rgba(16, 185, 129, 0.12) 0%, rgba(16, 185, 129, 0) 72%)',
            'radial-gradient(54% 48% at 88% 10%, rgba(124, 58, 237, 0.14) 0%, rgba(124, 58, 237, 0) 72%)',
          ].join(', '),
        }}
      />

      {/* Light mode concentric arcs and dot accents */}
      <svg
        className="absolute inset-0 h-full w-full opacity-70 dark:hidden"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="khatwa-dots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="rgba(15, 23, 42, 0.045)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#khatwa-dots)" />
        <g fill="none" stroke="rgba(124, 58, 237, 0.08)" strokeWidth="1">
          <circle cx="92%" cy="8%" r="190" />
          <circle cx="92%" cy="8%" r="320" />
          <circle cx="92%" cy="8%" r="450" />
        </g>
        <g fill="none" stroke="rgba(16, 185, 129, 0.09)" strokeWidth="1">
          <circle cx="10%" cy="94%" r="180" />
          <circle cx="10%" cy="94%" r="310" />
        </g>
      </svg>

      {/* Dark mode blurred radial mesh glows */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(58% 48% at 22% 96%, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0) 70%)',
            'radial-gradient(52% 46% at 88% 8%, rgba(124, 58, 237, 0.16) 0%, rgba(124, 58, 237, 0) 70%)',
            'radial-gradient(46% 42% at 92% 92%, rgba(124, 58, 237, 0.11) 0%, rgba(124, 58, 237, 0) 70%)',
          ].join(', '),
        }}
      />
      <div className="hidden dark:block absolute -bottom-32 left-1/4 h-[28rem] w-[28rem] rounded-full bg-emerald-500/[0.06] blur-3xl" />
      <div className="hidden dark:block absolute -top-24 -right-24 h-[26rem] w-[26rem] rounded-full bg-violet-600/[0.08] blur-3xl" />
    </div>
  );
}