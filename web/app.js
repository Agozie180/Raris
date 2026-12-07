import { demoWallet, isWallet, market, markets, onyxLink, order, research, treasury } from './onyx.js';
import { canApproveOrder, reportDownload, requestAdenaApproval } from './treasury-tools.js';

const screens = { overview: 'Treasury overview', research: 'Research', orders: 'Orders', markets: 'Markets' };
const newWallet = new URL(location.href).searchParams.get('wallet');
const state = {
  wallet: isWallet(newWallet) ? newWallet : demoWallet,
  data: null,
  markets: [],
  nextMarket: '',
  marketFailed: false,
  orderDetails: new Map(),
  latest: null,
  updated: null,
  loading: false,
  failed: false,
  filter: 'all',
};
const view = document.querySelector('#view');
const dialog = document.querySelector('#detail-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogBody = document.querySelector('#dialog-body');
const explorer = document.querySelector('#explorer');
const refreshButton = document.querySelector('#refresh');
const decimals = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });
const integers = new Intl.NumberFormat('en-US');
const utc = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'UTC' });
let refreshId = 0;
let detailId = 0;
const approvalRequests = new Map();

function h(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

const money = value => decimals.format(value / 1_000_000);
const capitalize = value => value.charAt(0).toUpperCase() + value.slice(1);
const short = value => `${value.slice(0, 7)}…${value.slice(-5)}`;

function route() {
  const name = location.hash.slice(1);
  return Object.hasOwn(screens, name) ? name : 'overview';
}

function nameOf(id) {
  return state.markets.find(item => item.id === id)?.name.replace(/ on GnoSwap$/, '') ?? id;
}

function badge(text, color = '') {
  return `<span class="badge ${color ? `badge-${color}` : ''}">${h(text)}</span>`;
}

function orderStatus(status) {
  const colors = { filled: 'positive', open: 'accent', expired: 'warning' };
  return badge(capitalize(status), colors[status]);
}

function amount(value, currency) {
  return `<span class="amount">${money(value)}<small>${currency}</small></span>`;
}

function message(text, error = false) {
  return `<p class="notice${error ? ' error' : ''}">${h(text)}</p>`;
}

function table(label, headers, rows, className = '') {
  return `<div class="table-scroll" role="region" aria-label="${h(label)}" tabindex="0">
    <table class="${className}"><thead><tr>${headers.map(([title, right]) => `<th scope="col"${right ? ' class="numeric"' : ''}>${title}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table>
  </div>`;
}

function section(title, content, link = '') {
  return `<section class="card"><header class="card-header"><h2 class="card-title">${title}</h2>${link}</header>${content}</section>`;
}

function itemButton(action, id, symbol, title, subtitle) {
  return `<button class="market-label" type="button" data-action="${action}" data-id="${h(id)}" aria-haspopup="dialog">
    <span class="inline-icon" aria-hidden="true">${h(symbol)}</span><span><strong>${h(title)}</strong><small>${h(subtitle)}</small></span></button>`;
}

function balanceCard(data) {
  const total = data.native + data.wrapped;
  const share = total > 0 ? data.wrapped / total * 100 : 0;
  return `<section class="balance-card">
    <div class="balance-main">
      <h2 class="card-title">Available balance</h2>
      <p class="balance-total">${money(total)} <small>GNOT</small></p>
      <div class="balance-legend">
        <div class="legend-item"><i class="swatch" aria-hidden="true"></i><span>Native GNOT</span><b>${money(data.native)}</b></div>
        <div class="legend-item"><i class="swatch wrapped" aria-hidden="true"></i><span>Wrapped GNOT</span><b>${money(data.wrapped)}</b></div>
      </div>
    </div>
    <div class="donut${total ? '' : ' zero'}" style="--share: ${share}%" role="img" aria-label="${Math.round(share)} percent wrapped GNOT"><span><b>${Math.round(share)}%</b><small>Wrapped</small></span></div>
  </section>`;
}

function policyCard(data) {
  return `<section class="card policy-card">
    <header class="policy-head"><h2 class="card-title">Spending controls</h2>${data.paused ? badge('Paused', 'warning') : badge('Active', 'positive')}</header>
    <div class="policy-cap">
      <p class="caption">UTC daily spending</p>
      <p class="policy-amount">${money(data.spent)} <span>/ ${money(data.daily)} GNOT</span></p>
      <progress class="meter" value="${Math.min(data.spent, data.daily)}" max="${data.daily}" aria-label="Daily spending cap used"></progress>
    </div>
    <dl class="policy-pairs"><div><dt>Per strategy</dt><dd>${money(data.allocation)} GNOT</dd></div><div><dt>Per research run</dt><dd>${money(data.perRun)} GNOT</dd></div></dl>
    <div class="policy-foot"><span class="caption">Resets at 00:00 UTC</span><button type="button" class="text-button" data-action="policy" aria-haspopup="dialog">Policy details <span aria-hidden="true">→</span></button></div>
  </section>`;
}

function ordersTable(orders, detailed = false) {
  if (!orders.length) return message(state.filter === 'all' || !detailed ? 'No orders recorded for this treasury.' : `No ${state.filter} orders in the recent activity.`);
  const headers = [['Market'], ['Side'], ['Status']];
  if (detailed) headers.push(['Quantity', true], ['Limit', true]);
  headers.push(['Settled', true]);
  const rows = orders.map(summary => {
    const order = state.orderDetails.get(summary.id);
    const { id, strategy, side, status } = order ?? summary;
    const title = order?.asset || nameOf(strategy);
    const unit = order?.wrapped ? 'wGNOT' : 'GNOT';
    return `<tr><td>${itemButton('order', id, title[0].toUpperCase(), title, `Order #${id}`)}</td>
      <td>${capitalize(side)}</td><td>${orderStatus(status)}</td>
      ${detailed ? `<td class="numeric">${order ? integers.format(order.units) : '—'}</td><td class="numeric">${order ? amount(order.limit, order.wrapped ? unit : 'GNOT/unit') : '—'}</td>` : ''}
      <td class="numeric">${order?.settled == null ? '—' : amount(order.settled, unit)}</td></tr>`;
  });
  return table('Limit orders', headers, rows, `order-table${detailed ? ' order-detail-table' : ''}`);
}

function researchCard(run, summary) {
  if (!run) return message(summary ? 'The latest decision could not be loaded.' : 'No research runs recorded.', Boolean(summary));
  const candidate = run.candidates.find(item => item.strategy === run.selected);
  return `<div class="research-summary">
    <div class="research-top"><span class="caption">Run #${h(run.id)}</span>${run.selected ? badge('Recommended', 'positive') : badge('Abstained')}</div>
    <h3>${run.selected ? h(nameOf(run.selected)) : 'No strategy selected'}</h3>
    <dl class="research-pairs">
      <div><dt>${candidate ? 'Risk score' : 'Research spend'}</dt><dd>${candidate ? `${candidate.risk}<small>/ 100</small>` : amount(run.cost, 'GNOT')}</dd></div>
      <div><dt>${candidate ? 'Confidence' : 'Candidates reviewed'}</dt><dd>${candidate ? `${candidate.confidence}<small>/ 100</small>` : run.candidates.length}</dd></div>
    </dl>
    <div class="research-foot"><span class="caption">${run.receipts.length} evidence ${run.receipts.length === 1 ? 'receipt' : 'receipts'}</span>
      <button class="text-button" type="button" data-action="research" data-id="${h(run.id)}" aria-haspopup="dialog">View decision <span aria-hidden="true">→</span></button>
    </div>
  </div>`;
}

function overview() {
  const data = state.data;
  return `<div class="summary-grid">${balanceCard(data)}${policyCard(data)}</div>
    <div class="activity-grid">
      ${section('Recent orders', ordersTable(data.orders.slice(0, 4)), '<a class="text-button" href="#orders">All orders <span aria-hidden="true">→</span></a>')}
      ${section('Latest research', researchCard(state.latest, data.runs[0]))}
    </div>`;
}

function allOrders() {
  const filters = ['all', 'filled', 'open', 'cancelled', 'expired'];
  const controls = `<div class="filters" aria-label="Order status filters">${filters.map(filter => `<button class="filter" type="button" data-action="filter" data-id="${filter}" aria-pressed="${filter === state.filter}">${capitalize(filter)}</button>`).join('')}</div>`;
  const orders = state.data.orders.filter(item => state.filter === 'all' || (state.orderDetails.get(item.id)?.status ?? item.status) === state.filter);
  return section('Order history', controls + ordersTable(orders, true));
}

function allResearch() {
  const { runs } = state.data;
  const rows = runs.map(run => `<tr><td>${itemButton('research', run.id, 'R', `Run #${run.id}`, run.strategy ? nameOf(run.strategy) : 'No strategy selected')}</td>
    <td>${run.strategy ? badge('Recommended', 'positive') : badge('Abstained')}</td>
    <td class="numeric">${run.id === state.latest?.id ? amount(state.latest.cost, 'GNOT') : '—'}</td></tr>`);
  const list = rows.length ? table('Research history', [['Research'], ['Decision'], ['Spent', true]], rows) : message('No research runs recorded for this treasury.');
  return `<div class="section-stack">${section('Research history', list)}</div>`;
}

function allMarkets() {
  if (state.marketFailed) return section('Strategy markets', message('Unable to read the market list. Refresh to try again.', true));
  if (state.loading && !state.updated) return '<div class="card skeleton" aria-hidden="true"></div>';
  const rows = state.markets.map(item => `<tr><td>${itemButton('market', item.id, item.name[0].toUpperCase(), item.name, item.id)}</td>
    <td>${item.venue}</td><td>${badge(capitalize(item.status), ['enabled', 'current'].includes(item.status) ? 'positive' : '')}</td>
    <td class="numeric">${item.bid === null ? '—' : amount(item.bid, 'GNOT')}</td><td class="numeric">${item.ask === null ? '—' : amount(item.ask, 'GNOT')}</td>
    <td class="numeric">${(item.yieldBps / 100).toFixed(2)}%</td></tr>`);
  const more = state.nextMarket ? '<div class="filters"><button class="button" type="button" data-action="more-markets">Load more markets</button></div>' : '';
  return section('Strategy markets', rows.length ? table('Onyx markets', [['Market'], ['Venue'], ['Status'], ['Bid', true], ['Ask', true], ['Advertised yield', true]], rows) + more : message('No markets listed.'));
}

function render() {
  const page = route();
  document.querySelector('#page-title').textContent = screens[page];
  document.querySelector('#crumb').textContent = capitalize(page);
  document.querySelector('#wallet-label').textContent = short(state.wallet);
  document.querySelector('#wallet-button').title = state.wallet;
  document.querySelector('#page-meta').textContent = state.loading
    ? 'Reading Onyx…'
    : state.failed && page !== 'markets' || state.marketFailed && page === 'markets'
      ? 'Onyx data unavailable'
      : state.updated ? `${page === 'markets' ? 'On-chain market data' : 'Public treasury'} · Synced ${utc.format(state.updated)} UTC` : 'Public treasury';
  for (const link of document.querySelectorAll('[data-view]')) {
    if (link.dataset.view === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  explorer.href = page === 'markets' ? onyxLink() : onyxLink(`treasury/${state.wallet}`);
  refreshButton.disabled = state.loading;
  view.setAttribute('aria-busy', String(state.loading));
  if (page === 'markets') view.innerHTML = allMarkets();
  else if (state.failed) view.innerHTML = section('Treasury unavailable', message('Onyx did not return the treasury. Refresh to try again.', true));
  else if (!state.data && state.loading) view.innerHTML = '<div class="summary-grid" aria-hidden="true"><div class="card skeleton skeleton-dark"></div><div class="card skeleton"></div></div>';
  else if (!state.data) view.innerHTML = section('Treasury not found', message('This address has no Raris treasury on Onyx.') + '<div class="filters"><button class="button" type="button" data-action="wallet">View another address</button></div>');
  else view.innerHTML = { overview, orders: allOrders, research: allResearch }[page]();
}

async function refresh() {
  const id = ++refreshId;
  state.loading = true;
  state.failed = false;
  render();
  const [walletResult, marketResult] = await Promise.allSettled([treasury(state.wallet), markets()]);
  const data = walletResult.status === 'fulfilled' ? walletResult.value : null;
  const [details, latest] = await Promise.all([
    Promise.allSettled(data?.orders.map(item => order(item.id)) ?? []),
    Promise.allSettled(data?.runs.length ? [research(data.runs[0].id)] : []),
  ]);
  if (id !== refreshId) return;
  state.data = data;
  state.failed = walletResult.status === 'rejected';
  state.marketFailed = marketResult.status === 'rejected';
  if (!state.marketFailed) {
    state.markets = marketResult.value.rows;
    state.nextMarket = marketResult.value.next;
  }
  state.orderDetails = new Map(details.filter(item => item.status === 'fulfilled').map(item => [item.value.id, item.value]));
  state.latest = latest[0]?.status === 'fulfilled' ? latest[0].value : null;
  state.updated = new Date();
  state.loading = false;
  render();
}

function field(label, value, full = false) {
  return `<div${full ? ' class="full"' : ''}><dt>${label}</dt><dd>${value}</dd></div>`;
}

function onyxAction(path) {
  return `<div class="dialog-actions"><a class="button primary-button" href="${onyxLink(path)}" target="_blank" rel="noopener noreferrer">View on Onyx <span aria-hidden="true">↗</span></a></div>`;
}

function recordTools(kind, id, approval = false) {
  const pending = approval ? approvalRequests.get(id) : undefined;
  const button = (action, label, style = 'button', disabled = false) =>
    `<button type="button" class="${style}" data-record-action="${action}" data-id="${h(id)}"${disabled ? ' disabled' : ''}>${label}</button>`;
  return `<div class="record-tools"><div class="record-buttons">
    ${approval ? button('approve', 'Approve in Adena', 'button primary-button', Boolean(pending)) : ''}
    ${button(kind, kind === 'order' ? 'Download order JSON' : 'Download run JSON')}
    ${kind === 'research' ? button('receipts', 'Download receipts CSV') : ''}
  </div><p class="record-status" role="status">${pending ?? ''}</p></div>`;
}

function showDialog(title, content) {
  dialogTitle.textContent = title;
  dialogBody.innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function walletDialog() {
  showDialog('View a treasury', `<form class="wallet-form">
    <p class="caption">Enter a public Gno address to view its Raris treasury on Onyx.</p>
    <label for="wallet-address">Wallet address</label>
    <input id="wallet-address" name="wallet" type="text" value="${h(state.wallet)}" spellcheck="false" autocapitalize="off" autocomplete="off" required>
    <div class="form-actions"><button class="button primary-button" type="submit">View treasury</button><button class="button" type="button" data-action="demo-wallet">Use demo address</button></div>
  </form>`);
  dialogBody.querySelector('input').select();
}

function switchWallet(address) {
  dialog.close();
  if (address === state.wallet) return;
  const url = new URL(location.href);
  if (address === demoWallet) url.searchParams.delete('wallet');
  else url.searchParams.set('wallet', address);
  history.replaceState(null, '', url);
  Object.assign(state, { wallet: address, data: null, orderDetails: new Map(), latest: null, updated: null, filter: 'all' });
  void refresh();
}

function policyDialog() {
  const data = state.data;
  showDialog('Treasury policy', `<dl class="field-list">
    ${field('Daily limit', amount(data.daily, 'GNOT'))}${field('Allocation per strategy', amount(data.allocation, 'GNOT'))}
    ${field('Research budget per run', amount(data.perRun, 'GNOT'))}${field('Owner approval above', amount(data.approval, 'GNOT'))}
    ${field('Maximum risk', `${data.maxRisk} / 100`)}${field('Minimum confidence', `${data.minConfidence} / 100`)}
    ${field('Delegated agent', h(data.agent || 'None'), true)}
  </dl>${onyxAction(`treasury/${state.wallet}`)}`);
}

function orderDialog(item) {
  const currency = item.wrapped ? 'wGNOT' : 'GNOT';
  return `<dl class="field-list">
    ${field('Market', h(item.asset || nameOf(item.strategy)))}${field('Status', orderStatus(item.status))}
    ${field('Side', capitalize(item.side))}${field(item.wrapped ? 'Quantity (base units)' : 'Quantity', integers.format(item.units))}
    ${field(item.side === 'buy' ? 'Maximum price' : 'Minimum price', amount(item.limit, item.wrapped ? currency : 'GNOT/unit'))}
    ${field('Settlement', item.settled === null ? '—' : amount(item.settled, currency))}
    ${item.fillPrice === null ? '' : field('Fill price', amount(item.fillPrice, 'GNOT/unit'))}
    ${item.run ? field('Research decision', `<button type="button" class="text-button" data-action="research" data-id="${h(item.run)}">Run #${h(item.run)} →</button>`) : ''}
    ${item.run ? field('Owner approval', item.approved ? 'Approved' : 'No approval recorded') : ''}
    ${field('Treasury owner', h(item.owner), true)}${field('Submitted by', h(item.signer), true)}
    ${item.executor ? field('Executed by', h(item.executor), true) : ''}
    ${field('Order actions', recordTools('order', item.id, canApproveOrder(item) && item.owner === state.wallet), true)}
  </dl>${onyxAction(`order/${item.id}`)}`;
}

function researchDialog(run) {
  const rows = run.candidates.map(candidate => `<tr><td>${h(nameOf(candidate.strategy))}</td><td class="numeric">${candidate.risk}</td><td class="numeric">${candidate.confidence}</td><td>${h(capitalize(candidate.result.replaceAll('-', ' ')))}</td></tr>`);
  return `<dl class="field-list">
    ${field('Decision', run.selected ? h(nameOf(run.selected)) : 'Abstained')}${field('Budget used', `${money(run.cost)} of ${money(run.limit)} GNOT`)}
    ${field('Treasury owner', h(run.owner), true)}
  </dl><h3 class="dialog-section">Candidate assessments</h3>${table('Candidate assessments', [['Strategy'], ['Risk', true], ['Confidence', true], ['Result']], rows)}
  <h3 class="dialog-section">Paid evidence</h3>${run.receipts.length ? run.receipts.map(receipt => `<div class="receipt"><div><strong>${h(capitalize(receipt.type))} · ${h(nameOf(receipt.strategy))}</strong>
    <small>Revision ${h(receipt.revision)} · Score ${h(receipt.score)} · ${h(short(receipt.publisher))}</small><small>${h(receipt.note)}</small></div>${amount(receipt.amount, 'GNOT')}</div>`).join('') : message('No evidence purchases.')}
  ${recordTools('research', run.id)}
  ${onyxAction(`run/${run.id}`)}`;
}

function marketDialog(item, id) {
  return `<dl class="field-list">
    ${item.liquidity ? field('Wrapped liquidity', amount(item.liquidity[0], 'wGNOT')) + field('Asset liquidity (base units)', integers.format(item.liquidity[1])) : ''}
    ${field('Market operator', h(item.operator), true)}
  </dl><h3 class="dialog-section">Available evidence</h3>
  ${item.reports.length ? item.reports.map(report => `<div class="receipt"><div><strong>${h(capitalize(report.type))}</strong>
    <small>Revision ${h(report.revision)} · ${h(short(report.publisher))}</small></div>${amount(report.cost, 'GNOT')}</div>`).join('') : message('No current reports are listed.')}
  ${onyxAction(`strategy/${id}`)}`;
}

async function openRecord(type, id) {
  const serial = ++detailId;
  const title = { order: `Order #${id}`, research: `Research run #${id}`, market: nameOf(id) }[type];
  const path = `${type === 'research' ? 'run' : type === 'market' ? 'strategy' : 'order'}/${id}`;
  showDialog(title, message('Reading Onyx…'));
  try {
    let content;
    if (type === 'order') content = orderDialog(state.orderDetails.get(id) ?? await order(id));
    else if (type === 'research') content = researchDialog(state.latest?.id === id ? state.latest : await research(id));
    else content = marketDialog(await market(id), id);
    if (serial === detailId && dialog.open) dialogBody.innerHTML = content;
  } catch {
    if (serial === detailId && dialog.open) dialogBody.innerHTML = message('This record could not be loaded.', true) + onyxAction(path);
  }
}

async function approveFromDialog(id, button, status) {
  if (approvalRequests.has(id)) throw new Error(approvalRequests.get(id));
  const pending = 'Waiting for the Adena approval.';
  const sent = 'Approval submitted. Check the order on Onyx to confirm.';
  approvalRequests.set(id, pending);
  try {
    status.textContent = 'Checking the order on Onyx…';
    const current = await order(id);
    if (activeApprovalButton(id) !== button) return;
    if (current.owner !== state.wallet) throw new Error('Open the order from the owner’s treasury.');
    if (!canApproveOrder(current)) {
      approvalRequests.delete(id);
      state.orderDetails.set(id, current);
      dialogBody.innerHTML = orderDialog(current);
      dialogBody.querySelector('button[data-record-action="order"]').focus();
      return;
    }
    status.textContent = 'Review the approval request in Adena.';
    await requestAdenaApproval(window.adena, current);
    approvalRequests.set(id, sent);
    status.textContent = sent;
    const updated = await order(id).catch(() => null);
    if (updated?.approved && updated.owner === state.wallet) {
      approvalRequests.delete(id);
      state.orderDetails.set(id, updated);
      if (activeApprovalButton(id)) {
        dialogBody.innerHTML = orderDialog(updated);
        dialogBody.querySelector('.record-status').textContent = 'Owner approval confirmed on Onyx.';
        dialogBody.querySelector('button[data-record-action="order"]').focus();
      }
    }
  } finally {
    if (approvalRequests.get(id) === pending) approvalRequests.delete(id);
    const active = activeApprovalButton(id);
    if (active && active !== button) {
      active.disabled = approvalRequests.has(id);
      active.closest('.record-tools').querySelector('.record-status').textContent = approvalRequests.get(id) ?? '';
    }
  }
}

function activeApprovalButton(id) {
  const button = dialogBody.querySelector('button[data-record-action="approve"]');
  return dialog.open && button?.dataset.id === id ? button : null;
}

function saveReport({ filename, type, content }) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

dialogBody.addEventListener('click', async event => {
  const button = event.target.closest('button[data-record-action]');
  if (!button || button.disabled) return;
  const { recordAction, id } = button.dataset;
  const status = button.closest('.record-tools').querySelector('.record-status');
  button.disabled = true;
  status.classList.remove('error');
  try {
    if (recordAction === 'approve') await approveFromDialog(id, button, status);
    else {
      status.textContent = 'Preparing the download…';
      saveReport(await reportDownload(recordAction, id));
      status.textContent = 'Download ready.';
    }
  } catch (error) {
    status.classList.add('error');
    status.textContent = error instanceof Error ? error.message : 'The request could not be completed.';
  } finally {
    button.disabled = recordAction === 'approve' && approvalRequests.has(id);
  }
});

refreshButton.addEventListener('click', refresh);
document.querySelector('#network-link').href = onyxLink();
document.querySelector('#wallet-button').addEventListener('click', walletDialog);
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
window.addEventListener('hashchange', render);
dialog.addEventListener('close', () => { detailId += 1; });
dialog.addEventListener('submit', event => {
  event.preventDefault();
  const input = event.target.elements.wallet;
  const address = input.value.trim();
  if (isWallet(address)) switchWallet(address);
  else {
    input.setCustomValidity('Enter a valid Gno wallet address beginning with g1.');
    input.reportValidity();
  }
});
dialog.addEventListener('input', event => event.target.setCustomValidity(''));

document.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === 'filter') {
    state.filter = id;
    render();
    view.querySelector('[aria-pressed="true"]').focus();
  } else if (action === 'wallet') walletDialog();
  else if (action === 'demo-wallet') switchWallet(demoWallet);
  else if (action === 'policy') policyDialog();
  else if (action === 'more-markets') {
    const offset = state.nextMarket;
    const request = refreshId;
    button.disabled = true;
    try {
      const { rows, next } = await markets(offset);
      if (request !== refreshId) return;
      state.markets.push(...rows);
      state.nextMarket = next;
      render();
    } catch {
      button.disabled = false;
      button.textContent = 'Retry loading markets';
    }
  } else void openRecord(action, id);
});

void refresh();
