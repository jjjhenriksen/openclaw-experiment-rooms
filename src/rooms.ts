export type Request = <T>(method: string, params: Record<string, unknown>) => Promise<T>;
export type Row = {
  key: string; sessionId: string; label?: string; displayName?: string; agentId?: string;
  archived?: boolean; forkSource?: {sessionKey: string; sessionId: string};
};
export const roomKind = (r: Row) => /^experiment-(room|checkpoint)-[0-9a-f-]{36}$/u.exec(r.label ?? "")?.[1];
export function rooms(request: Request) {
  async function describe(key: string, agentId?: string) {
    const {session} = await request<{session?: Row}>("sessions.describe", {key, ...(agentId ? {agentId} : {})});
    if (!session?.sessionId) throw new Error("Session is unavailable.");
    return session;
  }
  async function parent(row: Row) {
    const source = row.forkSource;
    if (!source) throw new Error("This session has no verified fork source.");
    const p = await describe(source.sessionKey);
    if (p.sessionId !== source.sessionId || p.archived) throw new Error("The original parent was replaced or archived.");
    return p;
  }
  return {
    describe,
    parent,
    async create(source: Row, title: string, kind: "room" | "checkpoint", id: string) {
      const clean = title.trim();
      if (!clean || clean.length > 100) throw new Error("Name must be 1–100 characters.");
      const fresh = await describe(source.key, source.agentId);
      if (fresh.sessionId !== source.sessionId || fresh.archived) throw new Error("Source changed; reopen this view.");
      return request<{key: string}>("sessions.create", {
        agentId: source.agentId, parentSessionKey: source.key, fork: true,
        forkFrom: "last-completed", visibility: "draft",
        label: "experiment-" + kind + "-" + id, displayName: clean,
        idempotencyKey: id,
      });
    },
    async archive(row: Row) {
      if (!roomKind(row)) throw new Error("Not an Experiment Rooms session.");
      await request("sessions.patch", {key: row.key, archived: true, expectedSessionId: row.sessionId});
    },
    async destination(row: Row) {
      if (roomKind(row) !== "room" || row.archived) throw new Error("Select an active experiment room.");
      let p = await parent(row);
      if (roomKind(p) === "checkpoint") p = await parent(p);
      return p;
    },
    async promote(row: Row, target: Row, note: string, id: string) {
      const clean = note.trim();
      if (!clean || clean.length > 8000) throw new Error("Note must be 1–8,000 characters.");
      const fresh = await describe(row.key, row.agentId);
      if (fresh.sessionId !== row.sessionId) throw new Error("Room changed; reopen this view.");
      const p = await this.destination(fresh);
      if (p.key !== target.key || p.sessionId !== target.sessionId) throw new Error("Promotion destination changed.");
      await request("chat.send", {
        sessionKey: p.key, expectedSessionId: p.sessionId, idempotencyKey: id,
        queueMode: "followup",
        message: "Reviewed finding from experiment room " + row.key + ":\n\n" + clean,
      });
    },
  };
}
