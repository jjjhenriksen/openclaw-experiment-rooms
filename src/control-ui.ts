import { defineControlUiPlugin } from "openclaw/plugin-sdk/control-ui";
import { roomKind, rooms, type Row } from "./rooms.js";
import "./control-ui.css";

export default defineControlUiPlugin({
  id: "experiment-rooms",
  activate(host) {
    host.ui.registerPanel({
      id: "experiment-rooms", label: "Experiment Rooms",
      mount(container, context) {
        const {host, signal} = context;
        const api = rooms((method, params) => host.request(method, params));
        const root = document.createElement("section");
        root.className = "experiment-rooms-panel";
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        function field<T extends "input" | "textarea">(tag: T, label: string) {
          const node = document.createElement(tag);
          node.setAttribute("aria-label", label);
          node.placeholder = label;
          root.append(node);
          return node;
        }
        let busy = false;
        const buttons: HTMLButtonElement[] = [];
        function button(label: string, action: () => unknown) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = label;
          buttons.push(b);
          root.append(b);
          b.onclick = async () => {
            if (busy || signal.aborted) return;
            busy = true;
            buttons.forEach(x => x.disabled = true);
            status.textContent = "";
            try { await action(); }
            catch (e) { if (!signal.aborted) status.textContent = e instanceof Error ? e.message : String(e); }
            finally { busy = false; buttons.forEach(x => x.disabled = false); }
          };
        }
        const title = document.createElement("h2");
        title.textContent = "Experiment Rooms";
        const caveat = document.createElement("p");
        caveat.textContent = "Forks separate chat history, not tools, files, or memory. A checkpoint is a named fork; leave its transcript untouched.";
        root.append(title, caveat, status);
        container.append(root);
        void (async () => {
          const row = await api.describe(context.props.sessionKey, context.props.agentId);
          if (signal.aborted) return;
          const kind = roomKind(row);
          const name = field("input", "Room or checkpoint name");
          name.maxLength = 100;
          let creation: {name: string; kind: "room" | "checkpoint"; id: string} | undefined;
          function create(kind: "room" | "checkpoint") {
            return async () => {
              if (!creation || creation.name !== name.value || creation.kind !== kind) {
                creation = {name: name.value, kind, id: crypto.randomUUID()};
              }
              const result = await api.create(row, name.value, kind, creation.id);
              creation = undefined;
              if (!signal.aborted) {
                status.textContent = "Fork created.";
                host.sessions.open({sessionKey: result.key, agentId: row.agentId ?? context.props.agentId});
              }
            };
          }
          button(kind === "checkpoint" ? "Branch from checkpoint" : "Open linked room", create("room"));
          if (!kind) button("Save named checkpoint", create("checkpoint"));
          if (kind) {
            button("Open fork source", async () => {
              const p = await api.parent(row);
              if (!signal.aborted) host.sessions.open({sessionKey: p.key, agentId: p.agentId ?? context.props.agentId});
            });
            button("Archive without promoting", async () => {
              await api.archive(row);
              if (!signal.aborted) status.textContent = "Archived. Nothing was sent to the parent.";
            });
          }
          if (kind === "room") {
            const target = await api.destination(row);
            if (signal.aborted) return;
            const note = field("textarea", "Write or paste only findings you want to send");
            note.maxLength = 8000;
            let pending: {text: string; id: string} | undefined;
            button("Send reviewed note to " + (target.displayName ?? target.key), async () => {
              const text = note.value;
              if (!pending || pending.text !== text) pending = {text, id: crypto.randomUUID()};
              await api.promote(row, target, text, pending.id);
              pending = undefined;
              if (!signal.aborted) {
                if (note.value === text) note.value = "";
                status.textContent = "Accepted by Gateway. The parent may start a turn.";
              }
            });
          }
        })().catch(e => { if (!signal.aborted) status.textContent = String(e); });
        return {dispose: () => root.remove()};
      },
    });
  },
});
