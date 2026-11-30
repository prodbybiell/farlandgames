<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Developer submissions are separate from the public catalog; approval uses an admin-checked atomic database function so authors cannot publish themselves.
- Editing or deleting an approved submission unpublishes its linked game, preventing stale approvals from exposing unreviewed changes.
- Submission assets use user-ID storage folders and owner/admin access; signed URLs enable the approved game's player to fetch the file.
- Use shared GameActivity with one cached get_game_activity query and immutable database time origins for illustrative counters; never overwrite real visits or distinct-player records, so displays stay synchronized and monotonic across sessions.
- Game chats reuse chat_messages with nullable game_id; global chat filters null and per-game chats filter their game ID, preserving history, server moderation and ban validation.
- Site text overrides are plain strings keyed by translation key and language with admin-only writes; sharing them through PrefsProvider allows content changes without executable code.
- Chat edits use an admin-checked RPC that preserves authorship and logs before/after text; ordinary users cannot update messages directly.
- Game and embed players share GameIntro and honor each game's optional Play gate before loading or redirecting to gameplay, preserving purchase locks.
- Publisher ads stay disabled until verified publisher setup and consent are ready; limit placements to one below the catalog or game content, never inside the player.
- Community content is admin-managed through RLS; UTC task rewards use atomic database claims after a server timestamp and minimum wait, preventing duplicate awards without implying gameplay telemetry.
- Farcoin balances subscribe to owner-filtered changes with effect cleanup; this keeps the header and open chat synchronized without exposing other players' balances.
- Queued content uses shared visibility fields and an admin-checked atomic publication function; this keeps catalog, news and tasks hidden until release.
- Chat is member-only with database validation and one uniquely named Realtime subscription per open chat, cleaned up on close; display names never determine privileges.
- Site backgrounds use admin-only writes and publication-scoped private storage reads; personal selection stays local and falls back to default when unpublished, keeping drafts hidden and content readable.
- User accounts store unique usernames and avatar paths in `profiles` while keeping permissions strictly in `user_roles` (`user`, `mod`, `admin`, `owner`) with Owner-only role/style RPCs; username sign-in resolves email only inside a server function to avoid exposing emails to anonymous clients.
- Bans enforce immediate restriction both via Realtime-driven UI replacement (`BannedScreen`) and server-side RLS/RPC guards (`is_user_banned`), keeping only admin support chat and sign-out reachable while automatically expiring temporary bans by timestamp.
- Festival participation, code redemption, votes and friendships use authenticated database RPCs; balance locks and unique claims prevent duplicate rewards, while achievements derive only from persisted actions.
- Festival configuration is persisted separately from packages and challenges; scoped Realtime activation updates and database timestamps keep event availability consistent without polling the database.
