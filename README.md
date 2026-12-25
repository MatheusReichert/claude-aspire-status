<div align="center">

# claude-aspire-status

**Your [Aspire](https://aspire.dev) app, at a glance, in the corner of [Claude Code](https://code.claude.com).**

<img src="assets/healthy.png" alt="Card reading: Aspire, Shop, healthy, localhost:15180">

![Claude Code mod](https://img.shields.io/badge/Claude_Code-mod-d97757)
![Aspire CLI](https://img.shields.io/badge/Aspire-CLI-7c3aed)

</div>

A small Claude Code mod that shows which AppHost is running, whether it is healthy, and where its dashboard is. Click the card and the dashboard opens, already signed in.

- **Small.** Four rows, floating just above the prompt. No AppHost running, no card.
- **Live.** It follows `aspire ps --follow`, so changes show up without polling.
- **Right project first.** With several AppHosts running, the one in your session's folder wins and the rest become `+1`, `+2`…
- **Keeps your token private.** The dashboard's login token is never drawn on screen or saved.

## Install

At the prompt of a Claude Code terminal session:

```text
/plugin install aspire-status --marketplace MatheusReichert/claude-aspire-status
```

Or from a shell:

```sh
claude plugin install aspire-status --marketplace MatheusReichert/claude-aspire-status
```

In the desktop app, click **+** next to the prompt box, then **Plugins** → **Add marketplace** with `MatheusReichert/claude-aspire-status`, then **Add plugin**.

Then start your app with `aspire run` or `aspire start`, and the card appears.

## What it shows

| Card | Meaning |
| --- | --- |
| <img src="assets/healthy.png" alt="Healthy card"> | **healthy**: every resource is healthy |
| <img src="assets/warning.png" alt="Warning card"> | **warning**: Aspire reports a warning |
| <img src="assets/unhealthy.png" alt="Unhealthy card"> | **unhealthy**: something is unhealthy |
| <img src="assets/hover.png" alt="Card under the mouse pointer"> | Under the mouse: click to open the dashboard |

It also says **starting** while Aspire has no health to report yet, and **offline** when the `aspire` command fails. It tries again every minute.

## Language

The card speaks **English** and **Brazilian Portuguese**. It follows your system's language and falls back to English. To choose one yourself, set the mod's `language` option to `en` or `pt` when you install it, or later in `/config`.

To add a language, add its texts to `hooks/i18n.ts` and its code to `userConfig` in `.claude-plugin/plugin.json`.

## Requirements

- **Claude Code** with mods. Built and tested on 2.1.358.
- **Aspire CLI** on your `PATH`, with support for `aspire ps --follow`. Tested on 17.0.2.
- **Fullscreen layout** in the terminal: run `/tui fullscreen`. The card needs a free area of 38 × 5 cells above the prompt.
- **Windows**, for the click. It opens the dashboard through `rundll32`. The mod has not been tested on macOS or Linux, and the click does not work there.

## What it runs

Mods run code on your machine, so here is all of it:

| Command | When |
| --- | --- |
| `aspire ps --follow --format json --output snapshot --nologo --non-interactive` | Once per session, in the background |
| `rundll32 url.dll,FileProtocolHandler <dashboard URL>` | When you click the card |

The mod sends nothing over the network itself, and it does not read or change your project files.

## Development

```sh
git clone https://github.com/MatheusReichert/claude-aspire-status
claude --plugin-dir ./claude-aspire-status      # run it
claude plugin validate ./claude-aspire-status   # check it
claude plugin test ./claude-aspire-status       # test it
```

| File | Role |
| --- | --- |
| `hooks/register.tsx` | Follows the CLI, places the card, opens the dashboard |
| `hooks/card.tsx` | Draws the card and hears the mouse |
| `hooks/i18n.ts` | The card's texts in each language |
| `hooks/format.ts` | Turns the CLI's JSON into what the card shows |

---

<sub>A community project, not affiliated with Microsoft or Anthropic.</sub>
