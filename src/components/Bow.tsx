/** The mark. `tied` fills the loops, so saving a piece ties its bow. */
export const Bow = ({ tied = true, className = '' }: { tied?: boolean; className?: string }) => (
  <svg className={`bowmark ${tied ? 'is-tied' : ''} ${className}`} viewBox="0 0 64 52" aria-hidden>
    <path className="tail" d="M30 24C27 33 20 40 13 48l7-1 3 4c6-8 10-17 11-26" />
    <path className="tail" d="M34 24c3 9 10 16 17 24l-7-1-3 4c-6-8-10-17-11-26" />
    <path className="loop" d="M32 21C25 9 8 1 4 8c-4 8-3 20 3 23 7 3 19-3 25-10Z" />
    <path className="loop" d="M32 21C39 9 56 1 60 8c4 8 3 20-3 23-7 3-19-3-25-10Z" />
    <path className="crease" d="M29 20C22 15 15 13 10 14M29 23c-6 3-12 4-16 3M35 20c7-5 14-7 19-6M35 23c6 3 12 4 16 3" />
    <rect className="knot" x="27.5" y="15.5" width="9" height="11" rx="4" />
  </svg>
)
