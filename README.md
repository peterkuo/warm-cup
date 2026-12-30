# Warm Cup

**Live site:** https://peterkuo.github.io/warm-cup/
**Directory:** https://peterkuo.github.io/webApps/
**Source:** https://github.com/peterkuo/warm-cup

Warm Cup (`v002 · Beta`) is a quiet, zero-upload static web app for sending a warm drink and a short note (up to 20 characters) without sounding overly sentimental.

- **Prepare:** Pick a ceramic cup of roasted tea, ginger tea, hot cocoa, or warm water. Write a short line (or tap one of four calm presets) and tap **Prepare link**. Both choices are encoded into the URL `#` fragment—nothing is uploaded to any server.
- **Hold & reveal:** The receiver sees only a quiet ceramic cup and faint rising steam. Press and hold for **2.5 seconds** with both hands: a soft amber warmth blooms around the clay body alongside a gentle synthesized water-bowl resonance (optional). Release after it warms, and the message rises on the wooden coaster above *"Sip it slow. No need to reply."*
- **Real-world desk backdrop & framing:** Import, drag-and-drop, or paste a photo of your own desk or table under **? → Background**, align the ceramic cup and wooden coaster onto your tabletop with soft depth-of-field blur, and lock the framing locally on your device.

## Platforms & Add to Home Screen

Designed mobile-first for single-hand or two-hand touch, and fully usable with mouse and keyboard (`Space` / `Enter` to hold) on desktop.

- **iPhone / iPad (Safari):** Open the live site, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** Open the `⋮` menu and select **Install** or **Add to Home screen**, then follow the prompts.

## Offline & Updates

- Browser visits automatically check for updates when online.
- Installed home-screen apps update only when you tap **Check for updates and install** inside `?`.
- Press `Ctrl+S` / `⌘S` (or use the download link in `?`) to save a single portable `offline.html` file. Portable HTML files remain fixed at the downloaded version and work offline without any network requests.

## Languages

Full interface in English and Traditional Chinese (`zh-TW`), with localized strings and system shell across 18 languages (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`). Automatic detection reads only the primary browser language and falls back to English.

## Privacy & Limitations

- **Zero uploads:** Drink choices and notes stay inside the URL `#` fragment (`#d=<drink>&m=<note>`). Avoid putting passwords or sensitive personal information in shareable links, as messaging apps and browser history store URLs.
- **Analytics:** Only the public GitHub Pages root counts anonymous page views via GoatCounter (`https://taione.goatcounter.com/count`, path `/warm-cup/`). Query parameters, URL hash notes, local/preview sessions, and `offline.html` are excluded.
- **Sound:** Synthesized via Web Audio API strictly during the 2.5-second hold (never uses silent background audio). Hardware mute switches may silence audio on phones; the visual warmth glow still works.

## Development

```sh
node tools/icons.mjs
node tools/offline.mjs
node tools/prepare-preview.mjs
node tools/preview.mjs
node --test tools/verify.mjs
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](LICENSE).
