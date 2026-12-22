// PostHog analytics for the marketing site, served as a small script (<script src="/api/ph" async> on every page).
// The project key lives in Vercel > Project > Settings > Environment Variables as POSTHOG_KEY (the phc_ key from
// PostHog > Settings > Project), so it is not in the code. Until it is set, this returns an empty script and nothing is sent.
// Events go through /arw on our own domain (see the rewrites in vercel.json). Ad blockers (uBlock Origin, AdGuard, Brave)
// use filter lists (EasyPrivacy, AdGuard Tracking) that block common PostHog paths wherever they are served: /ingest/i/v0/*,
// /i/v0/e/*, /posthog-recorder.js and /web-vitals-with-attribution.js. A blocked request shows as a red
// ERR_BLOCKED_BY_CLIENT error in the console and that data is lost, so this script avoids those paths:
//   - the proxy path is /arw, not /ingest;
//   - the session recorder and web vitals scripts are fetched under neutral names (rec.js, wva.js, wv.js), which
//     vercel.json maps back to PostHog's files;
//   - events PostHog's remote config sends to /i/v0/e/ go to /arw/ev/ instead, which vercel.json maps to /i/v0/e/.
// The old /ingest rewrites stay in vercel.json for pages that still have the previous script cached.
// Optional: POSTHOG_UI_HOST (default https://us.posthog.com) if the PostHog project is ever moved to the EU region.
//
// Heatmaps: PostHog only keeps clicks from the page addresses listed in its settings (Settings > Heatmaps > Heatmap
// capture URLs) and compares the whole address, so a visit from an ad (/replace-your-stack?utm_source=meta) would not
// count. HEATMAP_URLS files each page's clicks under its plain address, without the query string or #section.
//
// The same script also loads the Meta Pixel when META_PIXEL_ID is set (the dataset ID from Meta Events Manager >
// Data sources > Arrow website). It sends PageView on every page, ViewContent on the demo, pricing, platform and
// specialty pages, and Lead when a demo is booked or requested (arrowMeta in site.js and book.js). Visitors with Do Not
// Track on get no Pixel, as with PostHog. Until META_PIXEL_ID is set, no Meta code loads.
//
// Internal and automated visits load neither PostHog nor the Pixel, so they never count as visitors (INTERNAL below):
//   - any host that isn't runonarrow.com or one of its subdomains (Vercel previews on *.vercel.app, localhost);
//   - automated browsers (navigator.webdriver is set by Playwright, Puppeteer and Selenium) and bot, crawler,
//     headless, Lighthouse and screenshot user agents;
//   - a browser that has opened any page with ?internal=1. That sets the arw_internal cookie on .runonarrow.com,
//     which covers runonarrow.com, surgery.runonarrow.com and the app, and renews it on every visit.
//     ?internal=0 clears it. The app (app/src/instrumentation-client.ts) reads the same cookie.
//
// Email link scanners (SCANNER below): Microsoft's Safe Links and similar services open the links in an email in a real
// browser, so they look like Chrome on Windows and used to show up as visits, recordings and demo calendar views. Their
// page area is exactly as big as the screen, which a normal window never is because of the tabs, address bar and taskbar.
// PostHog and the Pixel wait on a browser that matches, and start if someone types on the page. That covers a person who
// browses in full screen (F11): they are counted from the moment they type, for example in the demo form.

const STUB = `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags onFeatureFlags onSessionId identify setPersonProperties group resetGroups reset get_distinct_id get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording captureException get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);`;

// Decides, in the visitor's browser, whether this visit is internal; sets window.__arwInternal.
const INTERNAL = `(function(){var on=false;try{var d=document,l=location,h=l.hostname,site=/(^|\\.)runonarrow\\.com$/.test(h),
dom=site?';domain=.runonarrow.com':'',q=new URLSearchParams(l.search),f=q.get('internal'),ua=navigator.userAgent||'';
if(f==='0'){d.cookie='arw_internal=;path=/;max-age=0'+dom;console.info('Arrow analytics: this browser counts as a visitor again.');}
else if(f==='1'||/(^|;\\s*)arw_internal=1(;|$)/.test(d.cookie)){on=true;d.cookie='arw_internal=1;path=/;max-age=34560000;samesite=lax'+dom;if(f)console.info('Arrow analytics: this browser is marked internal and is not tracked. Open any page with ?internal=0 to undo.');}
if(f!==null&&history.replaceState){q.delete('internal');var s=q.toString();history.replaceState(history.state,'',l.pathname+(s?'?'+s:'')+l.hash);}
if(!site||navigator.webdriver||/headless|bot\\b|bot\\/|crawl|spider|slurp|lighthouse|pagespeed|playwright|puppeteer|phantom|selenium|screenshot|vercel/i.test(ua))on=true;
}catch(e){}window.__arwInternal=on;if(on){window.__phq=null;window.__fbqq=null;}})();`;

// Decides whether this browser looks like an email link scanner. In PostHog, Dec 15 to 22, 2026, these visits had one of two
// profiles, both on Windows with no referring page:
//   - Chrome, 1920x1080 page and screen, Los Angeles time zone (Microsoft: Boydton, Des Moines, San Jose, Chennai);
//   - "Edge 12.246", a 2015 browser version, with the page as big as the screen (Council Bluffs).
// A maximized window on a 1920x1080 screen has a shorter page, so it does not match. Current Edge and Outlook don't either.
const SCANNER = `(function(){var on=false;try{var s=screen,ua=navigator.userAgent||'',tz='';
try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
if(/Windows NT/.test(ua)&&!document.referrer&&innerWidth===s.width&&innerHeight===s.height)
on=/Edge\\/12\\.246/.test(ua)||(/Chrome\\//.test(ua)&&!/Edg/.test(ua)&&s.width===1920&&s.height===1080&&tz==='America/Los_Angeles');
if(on&&sessionStorage.getItem('arw_typed')==='1')on=false;
}catch(e){}window.__arwScanner=on;})();`;

// PostHog before_send hook: on heatmap events only, drops ?query and #hash from the page addresses and joins the points of
// addresses that become the same. PostHog checks its page list after this runs. Every other event passes through unchanged.
const HEATMAP_URLS = `function(e){try{var d=e&&e.event==='$$heatmap'&&e.properties&&e.properties.$heatmap_data;if(d){var o={};Object.keys(d).forEach(function(u){var k=u.split(/[?#]/)[0];o[k]=(o[k]||[]).concat(d[u])});e.properties.$heatmap_data=o}}catch(x){}return e}`;

// Meta Pixel base code (Meta's standard loader), then queued events from site.js (window.arrowMeta).
const META = id => `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
if(!(navigator.doNotTrack==='1'||window.doNotTrack==='1')){
fbq('init',${JSON.stringify(id)});fbq('track','PageView');
if(/^\\/(demo|pricing|platform|specialties)(\\/|$)/.test(location.pathname))fbq('track','ViewContent',{content_name:location.pathname});
(function(){var q=window.__fbqq||[];window.__fbqq=null;for(var i=0;i<q.length;i++)fbq.apply(null,q[i]);})();
}else{window.__fbqq=null;}`;

export default function handler(req, res) {
  const key = (process.env.POSTHOG_KEY || '').trim();
  const pixel = (process.env.META_PIXEL_ID || '').trim();
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  const parts = [];
  if (/^phc_[A-Za-z0-9]+$/.test(key)) {
    const ui = process.env.POSTHOG_UI_HOST || 'https://us.posthog.com';
    const cfg = {
      api_host: '/arw',
      ui_host: ui,
      defaults: '2025-05-24',            // pageviews and pageleaves on every page, including history changes
      person_profiles: 'always',        // a profile for every visitor, so recordings can be labelled with city and state
                                        // (PostHog's "Visitor location" transformation sets it; shown by Person display name)
      autocapture: true,                // clicks on links and buttons; never the text typed into fields
      session_recording: { maskAllInputs: true },
      respect_dnt: true,
    };
    // Functions can't go through JSON, so they are added to the config as code.
    const fns = `,before_send:${HEATMAP_URLS},prepare_external_dependency_script:function(s){s.src=s.src.replace('/posthog-recorder.js','/rec.js').replace('/web-vitals-with-attribution.js','/wva.js').replace('/web-vitals.js','/wv.js');return s},`
      + `loaded:function(ph){var v=ph.analyticsDefaultEndpoint;try{Object.defineProperty(ph,'analyticsDefaultEndpoint',{configurable:true,get:function(){return v},set:function(x){v=x==='/i/v0/e/'?'/ev/':x}});ph.analyticsDefaultEndpoint=v}catch(e){}}}`;
    // Events the site sent before this script loaded (window.arrowTrack in site.js) are sent once PostHog is ready.
    parts.push(`${STUB}
posthog.init(${JSON.stringify(key)},${JSON.stringify(cfg).slice(0, -1)}${fns});
(function(){var q=window.__phq||[];window.__phq=null;for(var i=0;i<q.length;i++)posthog.capture(q[i][0],q[i][1]);})();`);
  }
  if (/^\d{10,20}$/.test(pixel)) parts.push(META(pixel));
  if (!parts.length) {
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send('/* analytics off */');
  }
  // Browsers keep it an hour; Vercel's edge keeps it a day and refreshes it in the background.
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(`${INTERNAL}
${SCANNER}
(function(){var started=false;
function start(){if(started)return;started=true;
${parts.join('\n')}
}
if(window.__arwInternal)return;
if(!window.__arwScanner)return start();
addEventListener('keydown',function typed(e){if(!e.isTrusted)return;removeEventListener('keydown',typed,true);
try{sessionStorage.setItem('arw_typed','1')}catch(x){}start();},true);
})();`);
}
