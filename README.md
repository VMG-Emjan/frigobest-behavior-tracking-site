# FrigoBest - Refrigerator Sales Site + Behavior Tracking System

> 🇹🇷 **Türkçe sürüm:** Bu projenin Türkçe belgeli hâli [Releases → Türkçe sürüm](https://github.com/VMG-Emjan/web-frigobest-tracking/releases/tag/turkce) altında. *(A Turkish-language edition is available under Releases.)*

## Files

| File | Description |
|-------|----------|
| `index.html` | Main site |
| `style.css` | Styling |
| `tracker.js` | Behavior tracking script |
| `app.js` | Site UI (filters, cart) |
| `dashboard.html` | Real-time analytics dashboard |

## How to Run

1. Open `index.html` in the browser (double-click it or use Live Server)
2. Browse the site, click on products, look at the ads
3. Click the 📊 button at the bottom left → the Dashboard opens
4. Download the JSON from the Dashboard → put it in the `Agent Dosyaları/agents/site-analitik-agent/data/imports/` folder

## What the Tracker Collects

| Data | localStorage Key | Description |
|------|-----------------|----------|
| Clicks | `fgb_clicks` | Every click: element, coordinates, time |
| Ads | `fgb_ads` | Impressions + clicks + banner clicks |
| Section durations | `fgb_section_totals` | Total ms spent in each section |
| Tab visibility | `fgb_visibility` | Tab hidden/visible + time away |
| Scroll | `fgb_scroll` | Max and average scroll depth |
| Navigation | `fgb_nav` | Nav link clicks |
| Performance | `fgb_perf` | Page load time |
| Session | `fgb_session` | Session ID, user agent, screen size |

## Usage from the Browser Console

```javascript
// Tüm veriyi al
FGBTracker.getAll()

// JSON dosyası indir
FGBTracker.exportJSON()

// Sadece reklam verisini gör
FGBTracker.getAds()

// Tüm veriyi sıfırla
FGBTracker.clearAll()
```

`getAll()` returns all data, `exportJSON()` downloads it as a JSON file, `getAds()` shows only the ad data and `clearAll()` resets all data.

## Agent Loop

Prompt for the agent (in Turkish): read the `HEARTBEAT.md` file of the `site-analitik-agent` (site analytics agent) and run this loop.

```
site-analitik-agent agentinin HEARTBEAT.md dosyasını oku ve bu döngüyü çalıştır.
```
