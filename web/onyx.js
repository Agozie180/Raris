const rpc = 'https://rpc.onyx.testnets.gno.land/abci_query';
export const demoWallet = 'g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2';
const realm = `gno.land/r/${demoWallet}/raris/v2`;
const explorer = `https://onyx.testnets.${realm}`;
export const onyxNetwork = { chainId: 'onyx-1', rpcUrl: new URL(rpc).origin };
export { realm as onyxRealm };

export function isWallet(address) {
  return /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(address ?? '');
}

export function onyxLink(path = '') {
  return path ? `${explorer}:${path}` : explorer;
}

// The deployed v2 realm exposes its public records through Render. Only parse
// the fields displayed here and fail visibly if the response schema changes.
async function read(path) {
  const utf8 = new TextEncoder().encode(`${realm}:${path}`);
  const hex = Array.from(utf8, byte => byte.toString(16).padStart(2, '0')).join('');
  const url = new URL(rpc);
  url.search = new URLSearchParams({ path: '"vm/qrender"', data: `0x${hex}` });
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error('The Onyx node is unavailable.');
  const result = (await response.json()).result?.response?.ResponseBase;
  if (!result?.Data || result.Error) throw new Error('Onyx could not return this record.');
  return new TextDecoder().decode(Uint8Array.from(atob(result.Data), char => char.charCodeAt(0)));
}

function fields(text, pattern) {
  const match = text.match(pattern);
  if (!match) throw new Error('Onyx returned an unexpected record.');
  return match.slice(1);
}

export async function treasury(address) {
  const text = await read(`treasury/${address}`);
  if (text.includes('This wallet has no treasury in Raris.')) return null;
  const balances = fields(text, /^\| (\d+) \| (\d+) \| (\d+) \| (true|false) \|$/m);
  const [allocation, perRun, approval] = fields(text, /Allocation limit (\d+) ugnot\. Research limit (\d+) ugnot per run\. Agent approval threshold (\d+) ugnot\./).map(Number);
  const [maxRisk, minConfidence] = fields(text, /Maximum risk (\d+)\/100\. Minimum confidence (\d+)\/100\./).map(Number);
  const [native, spent, daily] = balances.slice(0, 3).map(Number);
  const wrapped = Number(fields(text, /Wrapped balance (\d+) base units\./)[0]);
  const agent = text.match(/Delegated agent `([^`]+)`\./)?.[1] ?? null;
  const runs = Array.from(text.matchAll(/^- `:run\/(\d+)` · (abstained|recommended ([a-z0-9-]+))$/gm), ([, id, , strategy]) => ({ id, strategy }));
  const orders = Array.from(text.matchAll(/^- `:order\/(\d+)` · (buy|sell) ([a-z0-9-]+) · ([a-z]+)$/gm), ([, id, side, strategy, status]) => ({ id, side, strategy, status }));
  return { native, wrapped, spent, daily, allocation, perRun, approval, maxRisk, minConfidence, agent, paused: balances[3] === 'true', runs, orders };
}

export async function markets(offset = '') {
  const text = await read(offset ? `markets/${offset}` : '');
  if (!text.includes('## Strategy markets')) throw new Error('Onyx returned an unexpected market list.');
  const rows = Array.from(text.matchAll(/^\| ([a-z][a-z0-9-]*) \| ([^|]+?) \| (\d+) \| (GnoSwap|Demo) \| (\d+|—) \| (\d+|—) \| ([a-z]+) \|$/gm), ([, id, name, yieldBps, venue, bid, ask, status]) => ({
    id, name, yieldBps: Number(yieldBps), venue, bid: bid === '—' ? null : Number(bid), ask: ask === '—' ? null : Number(ask), status,
  }));
  return { rows, next: text.match(/Next page `:markets\/(\d+)`/)?.[1] ?? '' };
}

export async function market(id) {
  const text = await read(`strategy/${id}`);
  const [name] = fields(text, /^# (.+)$/m);
  const [operator] = fields(text, /Operator `([^`]+)`\./);
  const liquidity = text.match(/Pool balances are (\d+) wrapped base units and (\d+) asset base units\./);
  const reports = Array.from(text.matchAll(/^\| ([a-z]+) \| (\d+) \| `([^`]+)` \| (\d+) \|$/gm), ([, type, cost, publisher, revision]) => ({ type, cost: Number(cost), publisher, revision }));
  return { name, operator, liquidity: liquidity ? liquidity.slice(1).map(Number) : null, reports };
}

export async function research(id) {
  const text = await read(`run/${id}`);
  const [owner, outcome, selected, cost, limit] = fields(text, /Wallet `([^`]+)`\. (abstained|recommended ([a-z0-9-]+))\. Spent (\d+) of (\d+) ugnot\./);
  const candidates = Array.from(text.matchAll(/^\| ([a-z0-9-]+) \| (\d+) \| (\d+) \| ([a-z-]+) \|$/gm), ([, strategy, risk, confidence, result]) => ({ strategy, risk: Number(risk), confidence: Number(confidence), result }));
  const receipts = Array.from(text.matchAll(/^- ([a-z0-9-]+) · ([a-z]+) revision (\d+) · (\d+) ugnot to `([^`]+)` · score (\d+) · (.+)$/gm), ([, strategy, type, revision, amount, publisher, score, note]) => ({ strategy, type, revision, amount: Number(amount), publisher, score, note }));
  return { id, owner, selected, outcome, cost: Number(cost), limit: Number(limit), candidates, receipts };
}

export async function order(id) {
  const text = await read(`order/${id}`);
  const [side, units, strategy, limit, unit, status] = fields(text, /^(buy|sell) (\d+) ([a-z0-9-]+) units\. Limit (\d+) (wrapped base units total|ugnot per unit)\. Status \*\*([a-z]+)\*\*\.$/m);
  const [owner, signer] = fields(text, /Owner `([^`]+)`\. Submitted by `([^`]+)`\./);
  const wrapped = unit === 'wrapped base units total';
  const swap = text.match(/Swapped \d+ base units of `([^`]+)` for (\d+) wrapped base units\./);
  const sale = text.match(/Filled at (\d+) ugnot per unit\. Settled (\d+) ugnot\./);
  const approval = text.match(/Research `:run\/(\d+)`\. Explicit owner approval (true|false)\./);
  const executor = text.match(/Executor `([^`]+)`\./)?.[1];
  const settlement = swap?.[2] ?? sale?.[2];
  if (status === 'filled' && settlement === undefined) throw new Error('The settlement could not be read.');
  return {
    id, side, strategy, units: Number(units), limit: Number(limit), wrapped, status, owner, signer,
    asset: swap?.[1]?.split('.').at(-1), settled: settlement === undefined ? null : Number(settlement),
    fillPrice: sale ? Number(sale[1]) : null, executor, run: approval?.[1], approved: approval?.[2] === 'true',
  };
}

export function isRecordId(id) {
  return typeof id === 'string' && /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9_223_372_036_854_775_807n;
}

export async function receiptCSV(id) {
  if (!isRecordId(id)) throw new Error('Enter a valid research run ID.');
  const utf8 = new TextEncoder().encode(`${realm}.ReceiptCSV(${id})`);
  const hex = Array.from(utf8, byte => byte.toString(16).padStart(2, '0')).join('');
  const url = new URL(rpc);
  url.search = new URLSearchParams({ path: '"vm/qeval"', data: `0x${hex}` });
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error('The Onyx node is unavailable.');
  const result = (await response.json()).result?.response?.ResponseBase;
  if (!result?.Data || result.Error) throw new Error('Onyx could not return the receipts.');
  const text = new TextDecoder().decode(Uint8Array.from(atob(result.Data), char => char.charCodeAt(0)));
  const quoted = text.trim().match(/^\((".*") string\)$/)?.[1];
  const csv = quoted && JSON.parse(quoted);
  if (!csv?.startsWith('run,strategy,kind,revision,publisher,ugnot,score,valid_until_unix,note\n')) {
    throw new Error('Onyx returned an unexpected receipt export.');
  }
  return csv;
}
