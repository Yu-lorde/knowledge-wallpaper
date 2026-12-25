---
name: knowledge-wallpaper
description: Configure, build, and maintain a personalized interactive daily-learning wallpaper using the companion Knowledge Wallpaper template. Use for customized topics, background, news/paper digests, local Windows wallpaper setup, or scheduled issue updates.
---

# Knowledge Wallpaper

Operate on the user's chosen copy of this template (the directory containing `web/config.json`, `tools/update_issue.py` and `Start-Wallpaper.cmd`). Locate the copy first; do not touch other wallpapers, sites, startup settings, or accounts.

## Route deployment first

Prefer the requested deployment; if the user wants the same always-updated cloud experience, read `cloud/README.md`. Check whether the assistant actually has a private hosted site builder (ChatGPT Sites or equivalent), persistent storage, owner authorization to write, and a scheduler able to access sources and write the same data independent of the local computer.
- If supported, create a **new owner-private site** using the cloud adapter. Use the target user's own project identity. Test actual deployment, storage, update/readback and daily schedule before claiming end-to-end automation.
- If any required capability is unavailable, name the missing condition in plain language. Offer the local loopback workflow from the README, or a separately authorized private host and scheduler if supported. The local version can update while a suitable authorized runner is online, but cannot promise updates while that computer is off.
- Never make the Site public or bypass authentication to make a wallpaper work. A login-required wallpaper engine may need the user to sign in personally; never ask for or extract credentials.

## Configure

- Ask only for missing choices: topics and item counts, preferred update time/time zone, background image, color/font; use sensible defaults for the rest.
- Read `README.md` and `web/config.json`. Use the visual studio at /settings.html when the user prefers direct controls, or adapt the config; use contentTypes as a nonempty array of papers/news/notes, allowing any combination; read each selected type's count independently. Legacy kind=research maps to papers+news and kind=notes maps to notes. Never regenerate or delete historical data just because selections change. Keep unique stable topic IDs so archives and favorites continue to work.
- Keep a two-zone layout, restrained palette, consistent highlights, serif or sans typography as selected, and visible key information. The left image must be locally supplied or authorized for the intended audience. Never reuse another user's background, private content, URLs, credentials, or identity.
- Preserve the mouse hover preview, click-to-pin/unpin, touch/keyboard click fallback, reduced-motion behavior, date archives, favorites, and clickable vertical paging for Lively engines that do not forward wheel events.
- For local deployment serve the `web/` folder on loopback via `python tools/serve.py`; verify `/wallpaper.html` and `/index.html`. For Windows Lively give the exact local URL. Help set it as wallpaper only when the user asks; for explicitly requested Windows auto-start use the template's Enable-Autostart.cmd after the user has applied the wallpaper; confirm the registration and health log and explain the Lively CLI limitations. Don't enable startup/install software without authorization. Do not advise users to enter credentials in an untrusted wallpaper.

## Produce and update an issue

1. Read the config and recent `web/data/index.json` and dated issues. Deduplicate links/topics. Use the user's local date and distinguish publication date from today's digest date.
2. Research from verified primary sources. For papers explain problem, method, actual evidence and limitations; for news distinguish announcements, actual releases and future plans. For learning notes give a definition, concrete example and limitation/next step. Prefer original material; never invent links, measurements, authors, dates, grants or medical/financial outcomes. Label demo/simulated material. Fewer reliable items is better than fabricated filler.
3. Write JSON with `date` and `sections` keyed by configured id; see the README and docs/advanced.md for schema; emit arrays only for configured contentTypes, using an empty array for no reliable items. Keep summaries short and method/result expandable. Optional `highlights` must match literal text. Each item requires title, summary, and real HTTPS source link.
4. Use `python tools/update_issue.py issue.json` from the chosen template root. For an intentional correction to an existing date use `--replace`; do not replace unreviewed existing data. Verify saved content and index; keep historic issues. Report any invalid item or storage failure, not success.
5. Set up recurring execution only if asked. Use the user's chosen time zone, actual available scheduler and authorized file access. The schedule should read config, validate sources, run the same update, verify browser data, and report failures. A CSS refresh timer only reads existing data; it does not itself generate content. Explain whether the local computer must be online.

## Sharing

Share the clean template, not the user's populated installation. Prefer local loopback for private content; if a public hosted template is requested, remove private data and copyrighted or unlicensed assets, secrets, identifying URLs and IDs. Check license and publication scope before publishing. No automatic public share, purchase, paid API use, or account action.
