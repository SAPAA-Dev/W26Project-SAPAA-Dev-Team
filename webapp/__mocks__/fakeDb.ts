// A recording stand-in for the service-role Supabase client. A test queues the result of each statement
// (insert, update, delete or select) per table; every call is kept in `calls` for asserts.
export type Result = { data?: unknown; error?: { message: string; code?: string } | null };
export const calls: { table: string; op: string; steps: [string, unknown[]][] }[] = [];
export const rpcCalls: { name: string; args: unknown }[] = [];
const queues = new Map<string, Result[]>();
export const signed = { fn: jest.fn() };
export const removed = { fn: jest.fn() };

export function queue(table: string, op: string, ...results: Result[]) {
  queues.set(`${table}:${op}`, [...(queues.get(`${table}:${op}`) ?? []), ...results]);
}
export function queueRpc(name: string, ...results: Result[]) {
  queues.set(`rpc:${name}`, [...(queues.get(`rpc:${name}`) ?? []), ...results]);
}
export function resetFake() {
  calls.length = 0;
  rpcCalls.length = 0;
  queues.clear();
  signed.fn.mockReset();
  removed.fn.mockReset().mockResolvedValue({ data: [], error: null });
}
export const opsOf = (table: string, op: string) => calls.filter((c) => c.table === table && c.op === op);

function builder(table: string) {
  const call = { table, op: 'select', steps: [] as [string, unknown[]][] };
  calls.push(call);
  let chosen = false;
  const proxy: object = new Proxy(
    {},
    {
      get(_, prop: string) {
        if (prop === 'then') {
          return (resolve: (v: unknown) => void, reject: (e: unknown) => void) => {
            const next = queues.get(`${table}:${call.op}`)?.shift() ?? { data: call.op === 'select' ? [] : null };
            return Promise.resolve({ data: null, error: null, ...next }).then(resolve, reject);
          };
        }
        return (...args: unknown[]) => {
          if (!chosen && ['insert', 'update', 'delete', 'select'].includes(prop)) {
            call.op = prop;
            chosen = true;
          }
          call.steps.push([prop, args]);
          return proxy;
        };
      },
    },
  );
  return proxy;
}

export const fakeDb = () => ({
  from: (table: string) => builder(table),
  rpc: (name: string, args: unknown) => {
    rpcCalls.push({ name, args });
    const next = queues.get(`rpc:${name}`)?.shift() ?? { data: null, error: null };
    return Promise.resolve(next);
  },
  storage: { from: () => ({ createSignedUrls: (...a: unknown[]) => signed.fn(...a), remove: (...a: unknown[]) => removed.fn(...a) }) },
});
