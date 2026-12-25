# Experiment Rooms for OpenClaw

An OpenClaw Control UI session panel for the linked experiment workflow described in [Signal Max](https://x.com/valen_t_n/status/2136576239880081751). Native Side Chat already supplies a basic fork; this panel adds named rooms, reusable checkpoint forks, and a deliberate way to report a finding back.

Open **Experiment Rooms** from a session's panels. Name and open a room to fork through the last completed reply, or save a named checkpoint and later open it from the native session list to branch again. A checkpoint is a separate session: leave it untouched if you want to preserve the snapshot. No parent rewind is involved.

In a room, write or paste only the finding you intend to share, then click the button naming the destination. The Gateway accepts it as one ordinary parent message with the source room reference, so it can start an agent turn. A room created from a checkpoint sends to the checkpoint's original parent. If the original parent was reset or archived, promotion is refused. To discard without sharing, archive the room; restore is available via native session controls. No permanent delete is exposed.

## Boundaries

Built against OpenClaw 2026.12.10. The Gateway must allow Draft sessions. A fork is transcript isolation, **not** a tool, workspace, or memory sandbox. Room turns use normal agent permissions. Use a separately restricted agent/workspace for experiments that must not cause side effects. The plugin does not run a turn on fork creation and does not change Gateway settings. It calls standard Gateway methods under the viewer's existing authority.

## Build

With a compatible OpenClaw CLI on PATH and a current Node.js:

```sh
npm install
npx --no-install tsc -p tsconfig.json
openclaw plugins build
npm test
openclaw plugins validate --json
openclaw plugins pack --json
```

Tests cover the RPC workflow using a mocked host. Before deployment, smoke-test in a disposable Gateway: open the panel, create a checkpoint and room, verify inherited context and separate transcripts, send one reviewed note, and archive without a second send. Review and approve the exact package before activation.
