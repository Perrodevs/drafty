# Instructions for AI agents

Drafty is a Chrome extension with a side panel. You leave drafts of X posts in it. The person reads, edits and publishes them.

## Write a draft

If you have the Drafty tools (`create_draft`, `list_drafts`, `update_draft`, `delete_draft`), use them.

Otherwise edit `drafts/queue.json`. Create it with `[]` if it does not exist, and keep the drafts already there.

```json
{
  "id": "2026-12-25-short-name",
  "text": "The post, ready to publish",
  "media": "demo.mp4",
  "note": "Optional. For the person only"
}
```

- `id` must be unique.
- Aim for 280 characters. A link counts as 23.
- `media` is optional. Copy the file to `drafts/media/` and put only its name here. png, jpg, webp, gif, mp4, mov, webm. Letters, digits, spaces, dots, hyphens and underscores only.
- Write in the person's language and only claim things that are true of the project.

The open panel picks up changes in about 2 seconds.

## Never publish

Do not press Post on X, and do not script the X website to post, like, follow or reply. X forbids non-API automation of its site and can suspend the account for it. The person presses Post.

## Install

1. Put this folder somewhere permanent. Chrome runs the extension from it.
2. In Chrome, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select this folder.
3. Connect the agent:
   - **Claude desktop app:** open `drafty.mcpb`, confirm the install and choose this folder.
   - **Claude Code:** `claude mcp add --scope user drafty -- node "<this folder>/mcp/server.js"`
   - **Codex:** `codex mcp add drafty -- node "<this folder>/mcp/server.js"`
   - **Other MCP clients:** run `node "<this folder>/mcp/server.js"` over stdio. Needs Node 18 or later.

If you cannot click inside Chrome or the Claude app, do the rest and guide the person through those steps. Before installing, tell them what the extension can access: its side panel, local storage and downloads. It cannot read web pages.

## Develop

`mcp/server.js` is also packed inside `drafty.mcpb`, with `mcp/mcpb-manifest.json` as its `manifest.json`. After changing either one, rebuild the bundle with `npx @anthropic-ai/mcpb pack`.
