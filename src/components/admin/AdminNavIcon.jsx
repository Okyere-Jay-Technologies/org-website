/** Small line icons for the admin sidebar (24x24, stroke = currentColor). Decorative only. */
const PATHS = {
  home: "M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8M10 20v-5.5h4V20",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0",
  inbox: "M3 13h5l1.5 2.5h5L16 13h5M5 5h14l2 8v6H3v-6l2-8Z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  send: "M21 3 3 10.5l7 2.5m11-10-7 18-4-8m11-10-11 10",
  briefcase: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  building: "M4 21V4h10v17M14 9h6v12M7 8h3M7 12h3M7 16h3M17 13h0M17 17h0M2 21h20",
  layers: "M12 3 2 8l10 5 10-5-10-5ZM2 13l10 5 10-5M2 17.5l10 5 10-5",
  folder: "M3 6h6l2 2h10v11H3z",
  pen: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6",
  handshake: "m11 7-3-2-5 4 6 6 2 1 5-3 5-4-4-4-3 2h-3ZM8 14l2 2M11 11l3 3",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5h0",
  heart: "M12 20s-7.5-4.5-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.5-7.5 10-7.5 10Z",
  clipboard: "M8 4h8v3H8zM6 5.5H5V21h14V5.5h-1M8.5 12h7M8.5 16h5",
  userCog: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 10-5.5M18 15.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM18 12.5v1.5M18 20.5V22M21.2 15.4l-1.3.8M16.1 18.4l-1.3.8M21.2 19.4l-1.3-.8M16.1 16.4l-1.3-.8",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2",
  template: "M4 5h16v14H4zM4 5l8 7 8-7",
  list: "M9 6h11M9 12h11M9 18h11M4 6h0M4 12h0M4 18h0",
  shield: "M12 3 4 6v6c0 4.5 3.5 7.8 8 9 4.5-1.2 8-4.5 8-9V6l-8-3ZM9 12l2 2 4-4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.5-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4L10.6 6a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.5-2-1.5Z",
  chevron: "m9 6 6 6-6 6",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
};

export default function AdminNavIcon({ name, size = 18, className = "" }) {
  const d = PATHS[name];
  if (!d) return null;
  return (
    <svg className={`ojt-nav-icon ${className}`.trim()} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
