# Cursor MCP – Supabase

This folder configures the **Supabase MCP server** for Cursor so the AI can work with your Supabase project (schema, data, etc.).

## One-time setup

1. **Create a Supabase Personal Access Token**
   - Open [Supabase Dashboard → Account → Access Tokens](https://supabase.com/dashboard/account/tokens).
   - Create a new token and copy it.

2. **Put the token in `mcp.json`**
   - Edit `.cursor/mcp.json`.
   - Replace `YOUR_SUPABASE_PERSONAL_ACCESS_TOKEN` with your token.

3. **Reload Cursor**
   - Restart Cursor or use **Settings → Developer → Edit Config** so it picks up the MCP config.

## Project ref

The config uses project ref `hptwbovlxogxuhyawddg` (from your `VITE_SUPABASE_URL`). If you use a different project, change `--project-ref=...` in `mcp.json`.

## First time in this repo?

If `.cursor/mcp.json` doesn’t exist, copy the template:

```bash
cp .cursor/mcp.example.json .cursor/mcp.json
```

Then edit `.cursor/mcp.json` and replace `YOUR_SUPABASE_PERSONAL_ACCESS_TOKEN` with your token.

## Security

- **Do not commit your real token.** `mcp.json` is gitignored so your local token stays out of the repo.
- The server is started with `--read-only` so the AI can only read from Supabase, not write.
