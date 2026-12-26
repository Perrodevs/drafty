#!/usr/bin/env node
// Conector MCP de Drafty. Sin dependencias, sin red y sin puertos: habla por
// stdin/stdout con el agente y escribe borradores en la carpeta de la extensión.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';

const VERSION = '0.2.2';
const here = path.dirname(fileURLToPath(import.meta.url));
// Algunas versiones de la app de Claude pasan ${DOCUMENTS} o ${HOME} sin traducir.
const expand = (p) => p
  .replace(/^\/?\$\{DOCUMENTS\}/, () => path.join(os.homedir(), 'Documents'))
  .replace(/^(\/?\$\{HOME\}|~(?=\/|$))/, () => os.homedir());
const root = path.resolve(process.argv[2] ? expand(process.argv[2]) : path.join(here, '..'));
const dir = path.join(root, 'drafts');
const queueFile = path.join(dir, 'queue.json');
const linkFile = path.join(dir, 'connection.json');
const MEDIA = /\.(png|jpe?g|webp|gif|mp4|mov|webm)$/i;

function isDrafty() {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).name === 'Drafty'; }
  catch { return false; }
}

function writeJson(file, data) {
  // Escribir y renombrar: el panel nunca ve un archivo a medias.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

function readQueue() {
  if (!isDrafty()) throw new Error(`${root} is not the Drafty folder. Ask the user to set the Drafty folder (the one Chrome loads the extension from) in this connector's settings.`);
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  if (!fs.existsSync(queueFile)) return [];
  let data;
  try { data = JSON.parse(fs.readFileSync(queueFile, 'utf8')); }
  catch (e) { throw new Error(`drafts/queue.json is not valid JSON (${e.message}). Nothing was changed; fix that file first.`); }
  if (!Array.isArray(data)) throw new Error('drafts/queue.json must be a list. Nothing was changed; fix that file first.');
  return data;
}

function addMedia(source) {
  if (!path.isAbsolute(source)) throw new Error('media_path must be an absolute path on this computer.');
  if (!MEDIA.test(source)) throw new Error('Unsupported file. Use png, jpg, webp, gif, mp4, mov or webm.');
  if (!fs.statSync(source, { throwIfNoEntry: false })?.isFile()) throw new Error(`File not found: ${source}`);
  const { name, ext } = path.parse(source);
  const clean = name.normalize('NFD').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'media';
  const file = `${clean}-${randomUUID().slice(0, 6)}${ext.toLowerCase()}`.replace(/^-+/, '');
  fs.copyFileSync(source, path.join(dir, 'media', file));
  return file;
}

function checkText(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('text cannot be empty.');
  return text;
}

function find(queue, id) {
  const d = queue.find((x) => x?.id === id);
  if (!d) throw new Error(`No draft with id "${id}". Call list_drafts to see the ids.`);
  return d;
}

const str = (description) => ({ type: 'string', description });
const media = str('Optional. Absolute path of an image or video on this computer to go with the post. It is copied into Drafty.');
const note = str('Optional. A few words shown to the user above the draft, such as what it is for. Not part of the post.');

const tools = {
  create_draft: {
    description: "Leave a post for X (Twitter) ready in the user's Drafty panel in Chrome. This does not publish: the user reviews it, opens it in X and presses Post. Use it whenever the user asks for a post, tweet or draft in Drafty. Aim for 280 characters or fewer; a link counts as 23. Write in the user's language and only claim things that are true.",
    inputSchema: { type: 'object', properties: { text: str('The post, ready to publish.'), media_path: media, note }, required: ['text'] },
    annotations: { title: 'Create draft', readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    run({ text, media_path, note }) {
      const queue = readQueue();
      const d = { id: `${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`, text: checkText(text) };
      if (media_path) d.media = addMedia(media_path);
      if (note) d.note = String(note);
      writeJson(queueFile, [...queue, d]);
      return `Draft ${d.id} is in the Drafty panel. It is not published: the user opens it in X from there and presses Post.` +
        (d.media ? ' The text reaches X on its own; the user adds the image or video with the button in the panel.' : '');
    },
  },
  list_drafts: {
    description: 'List the drafts sent to Drafty, with their ids. Drafty does not report back which ones the user edited, published or discarded, so ask the user if that matters.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { title: 'List drafts', readOnlyHint: true, openWorldHint: false },
    run: () => JSON.stringify(readQueue(), null, 2),
  },
  update_draft: {
    description: "Change a draft in Drafty. Only the fields given change. New text replaces the user's own edits to that draft in the panel, so use the user's latest wording if they shared it.",
    inputSchema: { type: 'object', properties: { id: str('The draft id.'), text: str('New text of the post.'), media_path: media, note }, required: ['id'] },
    annotations: { title: 'Update draft', readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    run({ id, text, media_path, note }) {
      const queue = readQueue();
      const d = find(queue, id);
      if (text !== undefined) d.text = checkText(text);
      if (media_path) d.media = addMedia(media_path);
      if (note !== undefined) d.note = String(note);
      writeJson(queueFile, queue);
      return `Draft ${id} updated.`;
    },
  },
  delete_draft: {
    description: 'Remove a draft from Drafty. Use it only when the user asks. It does not delete anything on X.',
    inputSchema: { type: 'object', properties: { id: str('The draft id.') }, required: ['id'] },
    annotations: { title: 'Delete draft', readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    run({ id }) {
      const queue = readQueue();
      find(queue, id);
      writeJson(queueFile, queue.filter((x) => x?.id !== id));
      return `Draft ${id} deleted.`;
    },
  },
};

// El panel muestra "Claude conectado" mientras este archivo tenga una hora reciente.
function announce(client = '') {
  const agent = /claude|local-agent-mode/i.test(client) ? 'Claude' : /codex/i.test(client) ? 'Codex' : client || 'Agente';
  const beat = () => { try { if (isDrafty()) writeJson(linkFile, { agent, at: Date.now(), pid: process.pid }); } catch { /* se reintenta */ } };
  beat();
  setInterval(beat, 15000).unref();
}
process.on('exit', () => {
  try { if (JSON.parse(fs.readFileSync(linkFile, 'utf8')).pid === process.pid) fs.unlinkSync(linkFile); } catch { /* ya no está */ }
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));

const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');

function handle({ id, method, params = {} }) {
  if (id === undefined) return; // notificación
  if (method === 'initialize') {
    announce(params.clientInfo?.name);
    const known = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];
    return send({ id, result: {
      protocolVersion: known.includes(params.protocolVersion) ? params.protocolVersion : '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'drafty', title: 'Drafty', version: VERSION },
      instructions: 'Drafty shows drafts of X posts to the user in a Chrome side panel. You write them here; only the user publishes. Never press Post or script the X website.',
    } });
  }
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'tools/list') {
    return send({ id, result: { tools: Object.entries(tools).map(([name, { run, ...tool }]) => ({ name, ...tool })) } });
  }
  if (method === 'tools/call') {
    const tool = Object.hasOwn(tools, params.name) ? tools[params.name] : null;
    if (!tool) return send({ id, error: { code: -32602, message: `Unknown tool: ${params.name}` } });
    let text, isError = false;
    try { text = tool.run(params.arguments ?? {}); } catch (e) { text = e.message; isError = true; }
    return send({ id, result: { content: [{ type: 'text', text }], isError } });
  }
  send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
}

createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  let message;
  try { message = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  if (message && typeof message === 'object') handle(message);
}).on('close', () => process.exit(0));
