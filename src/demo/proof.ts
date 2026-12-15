import { load } from "./db";

const SAMPLE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640"><rect width="480" height="640" fill="#f3f6f4"/><rect x="40" y="60" width="400" height="520" rx="16" fill="#fff" stroke="#c9d4ce"/><text x="240" y="130" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="700" fill="#00804c">Transfer berhasil</text><text x="240" y="170" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#4b5563">Contoh bukti transfer (demo)</text><rect x="80" y="220" width="320" height="10" rx="5" fill="#dfe7e2"/><rect x="80" y="250" width="260" height="10" rx="5" fill="#dfe7e2"/><rect x="80" y="280" width="300" height="10" rx="5" fill="#dfe7e2"/></svg>',
)}`;

/** The proof photo of an admin donation in the demo: what the donor uploaded, or a sample slip. */
export function demoProofUrl(id: number) {
  return load().donations.find((row) => row.id === id)?.proof ?? SAMPLE;
}
