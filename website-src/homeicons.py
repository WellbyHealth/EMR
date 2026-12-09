"""Filled, SF Symbols-style glyphs for the home page's "Inside Arrow" grid (Dec 9, Yaniv: "I don't like these icons").
One distinct glyph per tool, drawn white on a solid tile in the group's colour, like iOS Settings. Shapes use
fill="#fff"; "cut" details use fill="var(--c)" so they read as holes in the glyph."""
W = 'fill="#fff"'
C = 'fill="var(--c)"'
S = 'fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'
SC = 'fill="none" stroke="var(--c)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'

GLYPH = {
 # before the visit
 "AI receptionist": f'<path {W} d="M6.6 3.2c.6-.3 1.3-.1 1.7.4l2 2.6c.4.5.4 1.2 0 1.7L9 9.4c.9 2 2.6 3.7 4.6 4.6l1.5-1.3c.5-.4 1.2-.4 1.7 0l2.6 2c.5.4.7 1.1.4 1.7l-.9 1.9c-.4.8-1.3 1.3-2.2 1.1C9.6 18.2 5.8 14.4 4.6 8.3c-.2-.9.3-1.8 1.1-2.2z"/><path {W} d="M18 2.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
 "Chat agent": f'<path {W} d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H11l-4.6 3.8c-.5.4-1.2 0-1.2-.6V16h-.2A1 1 0 014 15z"/><circle {C} cx="8.5" cy="9.5" r="1.3"/><circle {C} cx="12" cy="9.5" r="1.3"/><circle {C} cx="15.5" cy="9.5" r="1.3"/>',
 "Online booking": f'<circle {W} cx="12" cy="12" r="9"/><path {SC} d="M3.5 12h17M12 3c2.6 2.6 3.8 5.7 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.7-3.8-9S9.4 5.6 12 3z"/>',
 "Zocdoc and marketplaces": f'<path {W} d="M4.2 4h15.6l1.7 5a2.8 2.8 0 01-5 1.8 2.8 2.8 0 01-4.5 0 2.8 2.8 0 01-4.5 0A2.8 2.8 0 012.5 9z"/><path {W} d="M4.5 12.5c1.3.4 2.7.2 3.8-.5 1.1.7 2.4.9 3.7.6 1.3.3 2.6.1 3.7-.6 1.1.7 2.5.9 3.8.5V20a1 1 0 01-1 1h-4v-5h-5v5h-4a1 1 0 01-1-1z"/>',
 "Scheduling": f'<rect {W} x="3" y="4.5" width="18" height="16.5" rx="3"/><rect {W} x="7" y="2.5" width="2.2" height="4" rx="1.1"/><rect {W} x="14.8" y="2.5" width="2.2" height="4" rx="1.1"/><rect {C} x="3" y="8.5" width="18" height="1.4"/><g {C}><rect x="6" y="12" width="3" height="2.6" rx=".6"/><rect x="10.5" y="12" width="3" height="2.6" rx=".6"/><rect x="15" y="12" width="3" height="2.6" rx=".6"/><rect x="6" y="16" width="3" height="2.6" rx=".6"/><rect x="10.5" y="16" width="3" height="2.6" rx=".6"/></g>',
 "Reminders": f'<path {W} d="M12 2.5a1.3 1.3 0 011.3 1.3v.6a6.3 6.3 0 015 6.2v4.2l1.7 2.3c.4.6 0 1.4-.7 1.4H4.7c-.7 0-1.1-.8-.7-1.4l1.7-2.3v-4.2a6.3 6.3 0 015-6.2v-.6A1.3 1.3 0 0112 2.5zM9.6 19.6h4.8a2.4 2.4 0 01-4.8 0z"/>',
 "One inbox": f'<path {W} d="M5.6 4h12.8c.9 0 1.6.5 1.9 1.3L22 11v7a2.5 2.5 0 01-2.5 2.5h-15A2.5 2.5 0 012 18v-7l1.7-5.7C4 4.5 4.7 4 5.6 4z"/><path {C} d="M4.6 11.2l1.6-5h11.6l1.6 5h-4.2c-.5 0-.9.4-1 .9a2.2 2.2 0 01-4.4 0c-.1-.5-.5-.9-1-.9z"/>',
 "Intake and consent": f'<rect {W} x="4" y="3.5" width="16" height="18" rx="2.8"/><rect {C} x="8.5" y="2" width="7" height="3.6" rx="1.4"/><path {SC} d="M7.5 15.5c1.2-2.5 2.2-2.6 2.6-1.4.4 1.3.9 1.4 1.8.2.8-1.1 1.5-.9 1.9.3.3.8 1.2.9 2.7.4M7.5 10.5h9"/>',
 "Eligibility checks": f'<path {W} d="M12 2.3l7.8 2.9c.4.2.7.6.7 1.1v5.5c0 5-3.4 8.4-8 10.1-.3.1-.7.1-1 0-4.6-1.7-8-5.1-8-10.1V6.3c0-.5.3-.9.7-1.1z"/><path {SC} stroke-width="2.4" d="M8.3 12.2l2.5 2.5 4.9-5"/>',
 # in the room
 "Patient chart": f'<rect {W} x="2.5" y="4.5" width="19" height="15" rx="3"/><circle {C} cx="8.6" cy="10.5" r="2.4"/><path {C} d="M4.9 16.6c.5-2 2-3.1 3.7-3.1s3.2 1.1 3.7 3.1z"/><rect {C} x="14" y="9" width="5" height="1.8" rx=".9"/><rect {C} x="14" y="13" width="3.6" height="1.8" rx=".9"/>',
 "Ambient scribe": f'<rect {W} x="8.3" y="2" width="7.4" height="12.4" rx="3.7"/><path {S} d="M5.3 11a6.7 6.7 0 0013.4 0M12 17.8V21.5"/>',
 "Note templates": f'<path {W} d="M7.5 2.5h7.4l4.6 4.6V18a2.5 2.5 0 01-2.5 2.5h-9.5A2.5 2.5 0 015 18V5a2.5 2.5 0 012.5-2.5z"/><path {C} d="M14.4 2.5v3.6c0 .8.6 1.4 1.4 1.4h3.7z"/><rect {C} x="8" y="11" width="8" height="1.7" rx=".85"/><rect {C} x="8" y="14.6" width="5.5" height="1.7" rx=".85"/>',
 "Orders and labs": f'<path {W} d="M9 2.5h6a1 1 0 010 2h-.4v4.6l5 8.6A2.5 2.5 0 0117.4 21H6.6a2.5 2.5 0 01-2.2-3.3l5-8.6V4.5H9a1 1 0 010-2z"/><path {C} d="M7.2 15.5h9.6l1.6 2.8c.2.4-.1.8-.5.8H6.1c-.4 0-.7-.4-.5-.8z"/>',
 "E-prescribing": f'<path {W} d="M14.6 3.6a5.1 5.1 0 017.2 7.2l-11 11a5.1 5.1 0 01-7.2-7.2z"/><path {C} d="M9.1 9.1l5.8 5.8-4.6 4.6a3.3 3.3 0 01-4.6-4.6z" opacity=".55"/>',
 "Surgery centers": f'<rect {W} x="2.5" y="2.5" width="19" height="19" rx="5"/><path {C} d="M10.3 6.5h3.4v3.8h3.8v3.4h-3.8v3.8h-3.4v-3.8H6.5v-3.4h3.8z"/>',
 "Video visits": f'<rect {W} x="2" y="6" width="13.5" height="12" rx="3"/><path {W} d="M17 10.3l3.6-2.4c.6-.4 1.4 0 1.4.8v6.6c0 .8-.8 1.2-1.4.8L17 13.7z"/>',
 "Imaging orders": f'<rect {W} x="2.5" y="3.5" width="19" height="17" rx="3"/><path {C} d="M12 6.3c.6 0 1 .4 1 1v9.4a1 1 0 01-2 0V7.3c0-.6.4-1 1-1z"/><path {SC} stroke-width="1.6" d="M8 9.2h8M7.4 12h9.2M8 14.8h8"/>',
 "Referrals and faxes": f'<path {W} d="M7 2.5h10a1 1 0 011 1v4H6v-4a1 1 0 011-1z"/><rect {W} x="2.5" y="8.5" width="19" height="9" rx="2.5"/><path {W} d="M6.5 14h11v6.5a1 1 0 01-1 1h-9a1 1 0 01-1-1z"/><path {C} d="M8.5 16.2h7v1.4h-7zM8.5 18.6h5v1.4h-5z"/><circle {C} cx="17.6" cy="11.6" r="1.1"/>',
 # between visits
 "Patient links": f'<path {S} stroke-width="2.6" d="M10.2 13.8a4.2 4.2 0 006 0l3.3-3.3a4.2 4.2 0 00-6-6l-1.5 1.5"/><path {S} stroke-width="2.6" d="M13.8 10.2a4.2 4.2 0 00-6 0l-3.3 3.3a4.2 4.2 0 006 6l1.5-1.5"/>',
 "Recalls": f'<path {S} stroke-width="2.4" d="M4 12a8 8 0 102.3-5.7"/><path {W} d="M3 3.5l.4 5.6 5.6-.4z"/><path {S} stroke-width="2.2" d="M12 7.8V12l2.8 1.8"/>',
 "Drafted replies": f'<path {W} d="M10 2.5l1.8 5.2 5.2 1.8-5.2 1.8L10 16.5l-1.8-5.2L3 9.5l5.2-1.8z"/><path {W} d="M18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z"/>',
 "Supplement protocols": f'<path {W} d="M20.5 3.5C11 3.5 4.5 7.6 4.5 14.3c0 2 .6 3.6 1.5 4.7 1.1.9 2.7 1.5 4.7 1.5 6.7 0 9.8-6.5 9.8-17z"/><path {SC} stroke-width="1.8" d="M3.5 20.5c3.5-5 7-8.4 11.5-11"/>',
 "Auto-ship refills": f'<path {W} d="M2 6.5A1.5 1.5 0 013.5 5h10A1.5 1.5 0 0115 6.5V8h3.3c.5 0 .9.2 1.2.6l2.2 3c.2.3.3.6.3.9v3.5a1.5 1.5 0 01-1.5 1.5H2z"/><circle {W} cx="6.5" cy="18" r="2.6"/><circle {W} cx="17" cy="18" r="2.6"/><circle {C} cx="6.5" cy="18" r="1.1"/><circle {C} cx="17" cy="18" r="1.1"/><path {C} d="M15.8 9.8h2.2l1.7 2.4h-3.9z"/>',
 "Reviews": f'<path {W} d="M12 2.6l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 16.8l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z"/>',
 "Care plans and CCM": f'<path {W} d="M12 20.8l-1.3-1.2C5.6 15 2.5 12.1 2.5 8.4A4.9 4.9 0 017.5 3.5c1.8 0 3.4.8 4.5 2.1a5.9 5.9 0 014.5-2.1 4.9 4.9 0 015 4.9c0 3.7-3.1 6.6-8.2 11.2z"/><path {SC} stroke-width="1.8" d="M5.5 11h3l1.5-2.6 2.2 5 1.6-2.4h4.7"/>',
 # getting paid
 "Coding from the note": f'<path {S} stroke-width="2.6" d="M9.5 3.5L7.5 20.5M16.5 3.5l-2 17M4 9h16.5M3.5 15H20"/>',
 "Claims and ERAs": f'<path {W} d="M7 2.5h7.5L19 7v12a2.5 2.5 0 01-2.5 2.5h-9A2.5 2.5 0 015 19V5a2.5 2.5 0 012-2.5z"/><path {SC} stroke-width="1.9" d="M14 10.3c-.4-.8-1.2-1.2-2.1-1.2-1.2 0-2.1.6-2.1 1.6 0 2.2 4.5 1.1 4.5 3.4 0 1-1 1.7-2.3 1.7-1 0-1.9-.5-2.3-1.3M12 7.8v1.3M12 15.5v1.3"/>',
 "Denials and appeals": f'<path {W} d="M8.3 2.5h7.4l5.8 5.8v7.4l-5.8 5.8H8.3l-5.8-5.8V8.3z"/><path {SC} stroke-width="2.6" d="M9 9l6 6M15 9l-6 6"/>',
 "Prior authorization": f'<path {W} d="M12 2l2.3 1.6 2.8-.2 1 2.6 2.4 1.5-.6 2.7 1.2 2.6-2.1 1.8-.3 2.8-2.7.6-1.7 2.2-2.6-1L9.1 20l-1.7-2.2-2.7-.6-.3-2.8-2.1-1.8L3.5 10l-.6-2.7L5.3 5.8l1-2.6 2.8.2z"/><path {SC} stroke-width="2.4" d="M8.4 12l2.5 2.4 4.8-4.9"/>',
 "Patient payments": f'<rect {W} x="2" y="5" width="20" height="14.5" rx="3"/><rect {C} x="2" y="8.5" width="20" height="2.6"/><rect {C} x="5" y="14.6" width="5" height="1.8" rx=".9"/>',
 "Memberships and packages": f'<path {W} d="M3 7.5A2.5 2.5 0 015.5 5h13A2.5 2.5 0 0121 7.5v2a2.5 2.5 0 000 5v2a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 16.5v-2a2.5 2.5 0 000-5z"/><path {C} d="M12 8.3l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z"/>',
 "Superbills": f'<path {W} d="M5 2.5h14v19l-2.3-1.5-2.4 1.5-2.3-1.5-2.3 1.5-2.4-1.5L5 21.5z"/><rect {C} x="8" y="7" width="8" height="1.7" rx=".85"/><rect {C} x="8" y="10.6" width="8" height="1.7" rx=".85"/><rect {C} x="8" y="14.2" width="4.5" height="1.7" rx=".85"/>',
 "Payment plans": f'<path {W} d="M11 3.1v9.9h9.9A9.9 9.9 0 1111 3.1z"/><path {W} d="M13 1.5a9.6 9.6 0 019.5 9.5H13z"/>',
 "Tap to Pay": f'<path {S} stroke-width="2.3" d="M7.5 8.5a5 5 0 010 7M11.3 6a8.6 8.6 0 010 12M15.2 3.5a12.3 12.3 0 010 17"/><circle {W} cx="4" cy="12" r="1.8"/>',
 # running the practice
 "Ask Anna": f'<path {W} d="M12 3c5.2 0 9.5 3.5 9.5 7.9s-4.3 7.9-9.5 7.9c-1 0-2-.1-2.9-.4L5 20.5c-.6.2-1.2-.3-1-.9l.9-3.2C3.4 15 2.5 13 2.5 10.9 2.5 6.5 6.8 3 12 3z"/><path {SC} stroke-width="2.1" d="M9.7 8.9a2.4 2.4 0 014.6.9c0 1.6-2.3 1.9-2.3 3.4"/><circle {C} cx="12" cy="15.6" r="1.15"/>',
 "Morning briefing": f'<circle {W} cx="12" cy="12" r="4.6"/><path {S} stroke-width="2.2" d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
 "Owner view": f'<rect {W} x="3" y="12" width="4.4" height="9" rx="1.3"/><rect {W} x="9.8" y="7" width="4.4" height="14" rx="1.3"/><rect {W} x="16.6" y="3" width="4.4" height="18" rx="1.3"/>',
 "Vendor bills": f'<path {W} d="M3 9.5L12 3l9 6.5V10H3z"/><rect {W} x="3" y="19" width="18" height="2.5" rx="1"/><rect {W} x="5" y="11.3" width="2.6" height="6.4" rx=".6"/><rect {W} x="10.7" y="11.3" width="2.6" height="6.4" rx=".6"/><rect {W} x="16.4" y="11.3" width="2.6" height="6.4" rx=".6"/>',
 "Card spend": f'<path {W} d="M4.5 5.5h13a2.5 2.5 0 012.5 2.5v.5H4.5a.75.75 0 010-1.5H17"/><rect {W} x="2.5" y="7" width="19" height="13" rx="3"/><path {C} d="M15.5 11.5h6v4h-6a2 2 0 010-4z"/><circle {W} cx="16" cy="13.5" r="1"/>',
 "Payroll connection": f'<rect {W} x="2" y="5.5" width="20" height="13" rx="2.5"/><circle {C} cx="12" cy="12" r="3.2"/><circle {C} cx="5.8" cy="12" r="1.1"/><circle {C} cx="18.2" cy="12" r="1.1"/>',
 "Stock and lots": f'<path {W} d="M12 2.2l8.6 4.6v10.4L12 21.8l-8.6-4.6V6.8z"/><path {SC} stroke-width="1.8" d="M3.8 7l8.2 4.5L20.2 7M12 11.5v10"/>',
 "Purchase orders": f'<path {W} d="M2.5 3.5h2.2c.6 0 1.1.4 1.3 1l.4 1.5h14c.7 0 1.2.6 1 1.3l-1.6 6.4a2 2 0 01-2 1.5H8.6a2 2 0 01-2-1.5L4.2 5.5H2.5a1 1 0 010-2z"/><circle {W} cx="9" cy="19.5" r="1.9"/><circle {W} cx="17" cy="19.5" r="1.9"/>',
 "Accounting sync": f'<path {S} stroke-width="2.4" d="M19.5 10A7.7 7.7 0 005.6 7.4M4.5 14a7.7 7.7 0 0013.9 2.6"/><path {W} d="M3.5 3.8l1 5.4 5.2-1.7zM20.5 20.2l-1-5.4-5.2 1.7z"/>',
 "Team and timesheets": f'<circle {W} cx="9" cy="7.5" r="3.6"/><path {W} d="M2.5 19.5c.4-3.8 3.1-6 6.5-6s6.1 2.2 6.5 6c0 .6-.4 1-1 1h-11c-.6 0-1-.4-1-1z"/><circle {W} cx="17" cy="8.5" r="2.8"/><path {W} d="M16.6 13c3 .1 5 2 5.3 5.1 0 .5-.4.9-.9.9h-3.8c-.1-2.4-.9-4.4-2.3-5.6.5-.3 1.1-.4 1.7-.4z"/>',
}

COLOR = {"before": "#3E7BFA", "room": "#7C5CF0", "between": "#1FA463", "paid": "#E5487A", "ops": "#F08A1A"}

def glyph(name):
    return f'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">{GLYPH[name]}</svg>'
