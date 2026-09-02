/**
 * Dimensional SVG illustrations (spec §83). Layered gradients, highlights and
 * shadows — no flat clipart. All colors come from props or design tokens.
 */

export function GoldCoinIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} role="img" aria-label="سکه طلا">
      <defs>
        <linearGradient id="fb-coin-face" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FFF0BE" />
          <stop offset="0.45" stopColor="#F4B740" />
          <stop offset="1" stopColor="#B87A0E" />
        </linearGradient>
        <radialGradient id="fb-coin-glow" cx="0.35" cy="0.28" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="48" cy="84" rx="28" ry="6" fill="#000" opacity="0.16" />
      <circle cx="48" cy="54" r="30" fill="#8A5B08" opacity="0.55" />
      <circle cx="48" cy="46" r="30" fill="url(#fb-coin-face)" />
      <circle
        cx="48"
        cy="46"
        r="21"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <circle cx="48" cy="46" r="30" fill="url(#fb-coin-glow)" />
    </svg>
  );
}

export function VaultIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" className={className} role="img" aria-label="گاوصندوق دارایی">
      <defs>
        <linearGradient id="fb-vault-body" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="var(--color-surface)" />
          <stop offset="1" stopColor="var(--color-surface-2)" />
        </linearGradient>
        <linearGradient id="fb-vault-door" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-primary)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="88" rx="42" ry="6" fill="#000" opacity="0.14" />
      <rect
        x="14"
        y="12"
        width="92"
        height="70"
        rx="18"
        fill="url(#fb-vault-body)"
        stroke="var(--color-border)"
      />
      <rect x="26" y="22" width="68" height="50" rx="13" fill="url(#fb-vault-door)" />
      <circle cx="60" cy="47" r="13" fill="var(--color-surface)" opacity="0.92" />
      <circle cx="60" cy="47" r="5" fill="var(--color-primary)" />
      <path
        d="M60 34v-6M60 66v6M47 47h-6M73 47h6"
        stroke="var(--color-surface)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path d="M26 22h68" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  );
}

export function EmptyBoxIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" className={className} role="img" aria-label="باکس خالی">
      <defs>
        <linearGradient id="fb-empty-lid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="90" rx="38" ry="6" fill="#000" opacity="0.12" />
      <path
        d="M22 44h76v34a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10z"
        fill="var(--color-surface-2)"
        stroke="var(--color-border)"
      />
      <rect
        x="16"
        y="30"
        width="88"
        height="20"
        rx="9"
        fill="url(#fb-empty-lid)"
        stroke="var(--color-border)"
      />
      <path
        d="M60 30V12"
        stroke="var(--color-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      />
      <circle cx="60" cy="10" r="5" fill="var(--color-primary)" opacity="0.7" />
    </svg>
  );
}
