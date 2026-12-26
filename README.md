# Drafty

**Claude writes the post. You publish it on X.**

[Website](https://perrodevs.github.io/drafty/en/) | [Español](README.es.md)

![Drafty: Claude writes, you publish. A draft on a sheet of paper with an Open in X button.](docs/cover-en.png)

Tell Claude "write me a post in Drafty about what I built today" and the draft shows up in a Chrome panel, right next to X. Edit it, open X with the text filled in, and press Post yourself.

Drafty is free: no X API, no server, no keys. It works with Claude, Codex, and any agent that supports MCP or can write files.

## Install with your agent

Paste this to your agent:

```text
Download https://github.com/Perrodevs/drafty into a permanent folder, read AGENTS.md and help me install Drafty in Chrome and connect it to you. Before installing, tell me which permissions it asks for.
```

## Install by hand

You need Chrome 123 or later.

1. [Download the ZIP](https://github.com/Perrodevs/drafty/archive/refs/heads/main.zip) and unzip it into a folder you will not move or delete. Chrome runs the extension from there.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder that contains `manifest.json`.
3. Double-click `drafty.mcpb`. The Claude app asks you to confirm and choose the Drafty folder.

Click the Drafty icon in Chrome. When the panel says **Claude connected**, ask for a post in a new chat.

### Claude Code and Codex

Skip step 3 and run one of these with the path to your folder. They need Node 18 or later.

```sh
claude mcp add --scope user drafty -- node "/path/to/drafty/mcp/server.js"
codex mcp add drafty -- node "/path/to/drafty/mcp/server.js"
```

## Use

1. Ask your agent for a post in Drafty. Mention an image or video on your computer if you want one with it.
2. Edit the draft in the panel.
3. Choose **Open in X**. If you entered your username in the panel, your profile opens behind the post.
4. Add the image or video. **Copy image** gets it ready to paste. **Save video** shows it in its folder so you can drag it in. Wait until X says **Ready**.
5. Press Post on X, then choose **I published it** in Drafty.

## What it can see

The extension asks for three permissions: side panel, local storage and downloads. It cannot read web pages, X or your account.

The connector writes to Drafty's `drafts` folder and copies in the images or videos your agent points it to. It does not go online. What you write in a chat does go through the agent you use.

Drafty never publishes for you. X forbids scripting its website, so Drafty opens X's own [post link](https://docs.x.com/x-for-websites/post-button/guides/web-intent) and stops there.

## If something fails

| What you see | What to do |
| --- | --- |
| The panel does not say **Claude connected** | Keep the Claude app open. In the connector's settings, check that the chosen folder is the Drafty one. If you just installed it, quit the app completely and open it again. |
| Claude does not know Drafty | Use a new chat in the Claude app on the same computer. The connector lives there. |
| **Post** is greyed out on X | Wait for the video to finish uploading. |
| Your agent does not know what you published | Drafty does not report back. Only the panel knows. |

Drafty has been tested on Mac. It is built to work on Windows and Linux too, but nobody has confirmed it. [Tell us how it goes](https://github.com/Perrodevs/drafty/issues).

## License

[MIT](LICENSE). The typeface is Familjen Grotesk, under the [OFL](fonts/OFL.txt).

An independent project by [poshoDEV](https://github.com/Perrodevs), not affiliated with Anthropic or X.
