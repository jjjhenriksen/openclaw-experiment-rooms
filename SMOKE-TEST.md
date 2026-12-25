# Disposable Gateway smoke test — 2026-12-25

Package from ebd292e loaded on OpenClaw 2026.12.10 (cf31953) using an isolated loopback Gateway and local synthetic streaming model. The compiled plugin workflow was invoked over real Gateway RPC.

- A checkpoint and its child room inherited a completed synthetic exchange.
- A marker added to the room did not appear in the checkpoint or parent.
- One reviewed note was persisted in the original parent.
- Archiving the room succeeded and did not send another note.

The browser panel was not exercised; this test covered package loading and the Gateway workflow. The live Gateway was not changed.
