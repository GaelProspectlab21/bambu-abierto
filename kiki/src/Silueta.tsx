import type { Pose } from './lib/photos'

export function Silueta({ pose }: { pose: Pose }) {
  return <svg viewBox="0 0 80 150" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    {pose === 'lado'
      ? <><circle cx="40" cy="20" r="12" /><path d="M52 20l5 3-5 2M34 36c-6 8-7 22-5 36l1 20 2 48M46 36c7 8 7 22 4 36l-2 20 1 48M32 140h14M40 44c4 12 5 24 4 38" /></>
      : <><circle cx="40" cy="20" r="12" /><path d="M31 36c-9 1-14 5-15 12l-4 36M49 36c9 1 14 5 15 12l4 36M25 50l4 30-3 60M55 50l-4 30 3 60M40 92l-4 48M40 92l4 48" />{pose === 'espalda' ? <path d="M40 42v36M32 52l-3 10M48 52l3 10" strokeWidth="3" /> : <path d="M36 19h.1M44 19h.1M36 24q4 3 8 0" strokeWidth="3" />}</>}
  </g></svg>
}
