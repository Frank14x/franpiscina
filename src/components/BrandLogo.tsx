interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 36, className = '' }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      <g
        transform="translate(50 50)"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="0" cy="0" r="45" strokeWidth="5" />
        <circle cx="0" cy="0" r="37" strokeWidth="3.5" />
        <line x1="0" y1="-37" x2="0" y2="37" strokeWidth="3.5" />
        <line x1="0" y1="0" x2="37" y2="0" strokeWidth="3.5" />
        {/* Diagonal lines top-right */}
        <line x1="6" y1="-31" x2="17" y2="-36" strokeWidth="3" />
        <line x1="4" y1="-20" x2="25" y2="-32" strokeWidth="3" />
        <line x1="4" y1="-9" x2="32" y2="-25" strokeWidth="3" />
        <line x1="8" y1="-2" x2="35" y2="-16" strokeWidth="3" />
        <line x1="21" y1="-2" x2="36" y2="-9" strokeWidth="3" />
        {/* Waves bottom-right */}
        <path d="M 4 11 Q 10 5 16 11 T 29 11 T 36 9" strokeWidth="3.5" />
        <path d="M 4 22 Q 10 16 16 22 T 29 22 T 34 20" strokeWidth="3.5" />
        {/* Stylized seahorse left */}
        <path
          d="M -10 -24 C -20 -24 -24 -17 -20 -11 C -17 -7 -23 -4 -22 0 C -21 3 -16 4 -16 10 C -16 16 -22 22 -15 27 C -10 30 -6 26 -9 22 C -10 20 -13 20 -13 22"
          strokeWidth="3.5"
        />
        <path
          d="M -10 -24 C -5 -22 -4 -12 -9 -4 C -12 1 -9 8 -11 15"
          strokeWidth="3.5"
        />
        <line x1="-24" y1="-15" x2="-18" y2="-15" strokeWidth="3.2" />
      </g>
    </svg>
  );
}
