const P: Record<string, string> = {
  video: "M3 7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM16 10l5-3v10l-5-3",
  videoOff: "M3 3l18 18M10 5h4a2 2 0 0 1 2 2v4l5-3v9M16 16v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2",
  micOff: "M3 3l18 18M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.7M19 11a7 7 0 0 1-1.2 3.9M5 11a7 7 0 0 0 11.1 5.7M12 18v3",
  fax: "M7 9V3h10v6M5 9h14a2 2 0 0 1 2 2v6h-4M7 17H3v-6a2 2 0 0 1 2-2M7 14h10v7H7z",
  image: "M4 4h16v16H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  team: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  handoff: "M4 12h13M13 6l6 6-6 6M4 5v14",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  joint: "M9.5 2.5v6.2c-1.7.5-2.7 1.5-2.7 2.7 0 1.4 1.5 2.1 2.7 1.4.9.7 2.7.7 3.6 0 1.2.7 2.7 0 2.7-1.4 0-1.2-1-2.2-2.7-2.7V2.5M7 16.3h10M9.8 16.3v5.2M14.2 16.3v5.2",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10",
  tv: "M3 5h18v12H3zM8 21h8M12 17v4",
  pulse: "M3 12h4l2-5 4 10 2-5h6",
  tooth: "M7 3c-2.2 0-4 1.8-4 4.5 0 2 .8 3.4 1.5 5 .7 1.8.9 3.6 1.3 5.6.3 1.7.8 2.9 1.9 2.9 1.4 0 1.6-2.2 2-4 .3-1.4.8-2.5 2.3-2.5s2 1.1 2.3 2.5c.4 1.8.6 4 2 4 1.1 0 1.6-1.2 1.9-2.9.4-2 .6-3.8 1.3-5.6.7-1.6 1.5-3 1.5-5C21 4.8 19.2 3 17 3c-1.9 0-3 1-5 1S8.9 3 7 3Z",
  syringe: "M18 2l4 4M20 4l-9.5 9.5M14 4l6 6M15.5 8.5 7 17l-3 1 1-3 8.5-8.5M4 20l2-2",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6ZM9 12l2 2 4-4",
  user: "M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  door: "M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01",
  tag: "M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9ZM7.5 7.5h.01",
  heart: "M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z",
  thermo: "M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0ZM12 9v7",
  scale: "M4 7h16l-2 13H6ZM9 7a3 3 0 0 1 6 0M12 11v3",
  flag: "M5 21V4M5 4h12l-2 4 2 4H5",
  store: "M4 9h16l-1-5H5ZM5 9v11h14V9M9 20v-6h6v6",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  mapPin: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  lab: "M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10",
  today: "M3 10h18M7 3v4M17 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
  patients: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z",
  schedule: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  rcm: "M3 7h18v12H3zM3 11h18M7 15h4",
  crm: "M3 11l18-8-8 18-2-8-8-2Z",
  pharmacy: "M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7ZM7 10l7 7",
  finance: "M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7M2 10l10-7 10 7",
  ask: "M4 5h16v11H10l-4 4v-4H4ZM8 9.5h8M8 12.5h5",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M18 6 6 18M6 6l12 12",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3ZM19 11a7 7 0 0 1-14 0M12 18v3",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4Z",
  check: "M20 6 9 17l-5-5",
  phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14M13 6l6 6-6 6",
  owner: "M3 3v18h18M7 15l4-4 3 3 5-6",
  phoneapp: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2",
  sms: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2ZM8 9h8M8 13h5",
  email: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM22 7l-10 7L2 7",
  voicemail: "M6 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM18 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM6 16h12",
  chat: "M8 10h.01M12 10h.01M16 10h.01M21 12a9 9 0 0 1-13.3 7.9L3 21l1.1-4.7A9 9 0 1 1 21 12Z",
  note: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM14 3v6h6M8 13h8M8 17h5",
  layers: "M12 2 2 7l10 5 10-5ZM2 17l10 5 10-5M2 12l10 5 10-5",
  back: "M19 12H5M11 18l-6-6 6-6",
  alert: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  visit: "M9 3h6v4H9zM5 5h4M15 5h4v16H5V5M9 12h6M12 9v6",
  dollar: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  pill: "M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7ZM7 10l7 7",
  box: "M21 8 12 3 3 8v8l9 5 9-5ZM3 8l9 5 9-5M12 13v8",
  claim: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM14 3v6h6M9 15l2 2 4-4",
  chevron: "M6 9l6 6 6-6",
  spark: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8v8M8 12h8",
};

export function Icon({ name, className = "ico", size }: { name: keyof typeof P | string; className?: string; size?: number }) {
  // WhatsApp: its official glyph in WhatsApp green (brand/marks/whatsapp/), never redrawn or recolored, at 14px or more.
  // eslint-disable-next-line @next/next/no-img-element
  if (name === "whatsapp") { const s = Math.max(size ?? 18, 14); return <img className={`${className} ico-wa`} src="/partners/whatsapp.svg" width={s} height={s} alt="" aria-hidden="true" />; }
  // Instagram: its official gradient glyph (brand/marks/brandfetch/instagram/), never redrawn or recolored.
  // eslint-disable-next-line @next/next/no-img-element
  if (name === "instagram") { const s = Math.max(size ?? 18, 14); return <img className={`${className} ico-wa`} src="/partners/instagram.svg" width={s} height={s} alt="" aria-hidden="true" />; }
  return (
    <svg className={className} width={size ?? 18} height={size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name] ?? ""} />
    </svg>
  );
}
