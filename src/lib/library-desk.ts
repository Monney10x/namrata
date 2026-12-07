import { createServerFn } from "@tanstack/react-start";

export const readDesk = createServerFn({ method: "POST" }).handler(async () => {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  const rows = await sql<{ payload: string }>`select payload from library_admin where id = 1`;
  return { payload: rows[0]?.payload ?? null };
});

export const writeDesk = createServerFn({ method: "POST" })
  .validator((input: { payload: string }) => ({ payload: String(input?.payload ?? "") }))
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await sql`
      insert into library_admin (id, payload)
      values (1, ${data.payload})
      on conflict (id) do update set payload = excluded.payload, updated_at = now()
    `;
    return { ok: true };
  });
