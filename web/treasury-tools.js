import { isRecordId, isWallet, onyxLink, onyxNetwork, onyxRealm, order, receiptCSV, research } from './onyx.js';

export function canApproveOrder(item) {
  return item.side === 'buy' && item.status === 'open' && item.run && !item.approved && item.signer !== item.owner;
}

function walletError(response, fallback) {
  if (response?.code === 4000) return new Error('The Adena request was declined.');
  if (response?.type === 'WALLET_LOCKED') return new Error('Unlock Adena and try again.');
  if (response?.type === 'UNADDED_NETWORK') return new Error('Enable Testnet Mode and select Onyx in Adena.');
  return new Error(fallback);
}

export async function requestAdenaApproval(wallet, item) {
  if (!canApproveOrder(item) || !isRecordId(item.id) || !isWallet(item.owner)) {
    throw new Error('Select an open delegated buy awaiting owner approval.');
  }
  if (!wallet?.AddEstablish || !wallet?.GetAccount || !wallet?.DoContract) {
    throw new Error('Install or unlock Adena to approve this buy.');
  }
  const connection = await wallet.AddEstablish('Raris', onyxNetwork.chainId);
  if (connection?.status !== 'success' && connection?.type !== 'ALREADY_CONNECTED') {
    throw walletError(connection, 'Adena could not connect to Raris.');
  }
  const account = await wallet.GetAccount();
  if (account?.status !== 'success') throw walletError(account, 'Adena could not read the active account.');
  if (account.data?.chainId !== onyxNetwork.chainId) {
    throw new Error('Select Onyx (onyx-1) in Adena and try again.');
  }
  if (account.data.address !== item.owner) throw new Error('Select the treasury owner account in Adena.');

  const result = await wallet.DoContract({
    networkInfo: onyxNetwork,
    messages: [{
      type: '/vm.m_call',
      value: { caller: item.owner, send: '', pkg_path: onyxRealm, func: 'ApproveOrder', args: [item.id] },
    }],
    memo: `Approve Raris order ${item.id}`,
  });
  if (result?.status !== 'success' || result.code !== 0) {
    throw walletError(result, 'Adena could not confirm the approval. Check the order on Onyx before retrying.');
  }
}

function runReport(run) {
  return {
    run_id: run.id,
    owner: run.owner,
    outcome: run.selected ? 'recommended' : 'abstained',
    recommended_strategy: run.selected ?? null,
    budget_ugnot: String(run.limit),
    spent_ugnot: String(run.cost),
    assessments: run.candidates,
    receipts: run.receipts.map(receipt => ({
      strategy: receipt.strategy,
      kind: receipt.type,
      revision: receipt.revision,
      publisher: receipt.publisher,
      paid_ugnot: String(receipt.amount),
      score: receipt.score,
      note: receipt.note,
    })),
  };
}

function orderReport(item) {
  return {
    order_id: item.id,
    owner: item.owner,
    submitted_by: item.signer,
    strategy: item.strategy,
    venue: item.wrapped ? 'gnoswap' : 'demo',
    side: item.side,
    status: item.status,
    units: String(item.units),
    limit: String(item.limit),
    limit_unit: item.wrapped ? 'wugnot_total' : 'ugnot_per_unit',
    research_run_id: item.run ?? null,
    owner_approved: item.run ? item.approved : null,
    settled_amount: item.settled === null ? null : String(item.settled),
    settled_unit: item.settled === null ? null : item.wrapped ? 'wugnot' : 'ugnot',
    asset: item.asset ?? null,
    executor: item.executor ?? null,
    fill_price_ugnot: item.fillPrice === null ? null : String(item.fillPrice),
  };
}

export async function reportDownload(kind, id) {
  if (!isRecordId(id)) throw new Error('Enter a valid Onyx record ID.');
  if (kind === 'receipts') {
    return { filename: `raris-run-${id}-receipts.csv`, type: 'text/csv;charset=utf-8', content: await receiptCSV(id) };
  }
  if (kind !== 'research' && kind !== 'order') throw new Error('Choose a research run or order to download.');
  const record = kind === 'order' ? orderReport(await order(id)) : runReport(await research(id));
  const path = kind === 'order' ? 'order' : 'run';
  const source = { chain_id: onyxNetwork.chainId, url: onyxLink(`${path}/${id}`) };
  return {
    filename: `raris-${path}-${id}.json`,
    type: 'application/json',
    content: `${JSON.stringify({ source, record }, null, 2)}\n`,
  };
}
