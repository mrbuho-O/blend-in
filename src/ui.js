import { DAY, POOL, ROUNDS, judge } from './model.js';

const $ = (id) => document.getElementById(id);
const money = (value) => `${value.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })} USDT`;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Part 1: the watcher's puzzles
let round = 0;
let score = 0;

function eventLine(tag, [time, address, amount], word) {
  const line = element(tag, undefined, 'event');
  line.append(element('span', time, 'note'), element('span', `${word} ${address}`, 'mono'), element('strong', money(amount)));
  return line;
}

function drawRound() {
  const { deposits, withdrawals } = ROUNDS[round];
  $('progress').textContent = `Round ${round + 1} of ${ROUNDS.length}`;
  $('question').textContent = withdrawals.length === 1 ? 'This money just left the pool:' : 'These two sums just left the pool:';
  $('withdrawals').replaceChildren(...withdrawals.map((entry) => eventLine('li', entry, 'to')));
  $('deposits').replaceChildren(...deposits.map((entry, index) => {
    const button = eventLine('button', entry, 'from');
    button.classList.add('choice');
    button.addEventListener('click', () => answer(index, button));
    return button;
  }));
  $('cant-tell').className = 'choice center';
  $('cant-tell').disabled = false;
  $('feedback').hidden = $('next').hidden = true;
}

function answer(choice, button) {
  const { answer: right, why } = ROUNDS[round];
  const correct = choice === right;
  if (correct) score += 1;
  const all = [...$('deposits').children, $('cant-tell')];
  all.forEach((entry) => { entry.disabled = true; });
  all[right ?? all.length - 1].classList.add('right');
  if (!correct) button.classList.add('wrong');
  $('verdict').textContent = correct ? 'Right.' : 'Not quite.';
  $('why').textContent = why;
  $('feedback').hidden = $('next').hidden = false;
  $('next').textContent = round + 1 < ROUNDS.length ? 'Next' : `You got ${score} of ${ROUNDS.length}. Hide your own payment`;
  $('next').focus({ preventScroll: true });
}

$('cant-tell').addEventListener('click', () => answer(null, $('cant-tell')));
$('next').addEventListener('click', () => {
  if (round + 1 < ROUNDS.length) { round += 1; drawRound(); return; }
  $('plan-section').scrollIntoView();
  round = score = 0;
  drawRound();
});

// Part 2: the plan
const DEPOSITS = [50, 100, 200, 500, 1000, 487.35];
const SHARES = { 1: 0.25, 2: 0.5, 3: 0.8, 4: 0.997 }; // the last one is everything, less a fee
const WAITS = [[1, '1 hour'], [6, '6 hours'], [DAY, '1 day'], [2 * DAY, '2 days'], [4 * DAY, '4 days'], [6 * DAY, '6 days']];

const REASONS = {
  none: 'There is no withdrawal to match. The watcher sees that you deposited, and nothing after that.',
  address: 'You used the same address on both sides, so nothing else matters.',
  amount: 'The watcher keeps the deposits that match the amount you took out.',
  misled: 'Your amount matches deposits other people made. A careful watcher also looks at larger deposits, so treat this as a bonus.',
  size: 'No single deposit matches the amount, so every deposit that was large enough stays possible.',
};

function drawPlan() {
  const deposit = DEPOSITS[$('deposit').value];
  const withdraw = Math.round(deposit * SHARES[$('withdraw').value] * 100) / 100;
  const [wait, waitText] = WAITS[$('wait').value];
  const route = new FormData($('plan')).get('route');
  const { clue, count, exposed, misled } = judge({ deposit, route, withdraw, wait });
  $('deposit-out').textContent = money(deposit);
  $('withdraw-out').textContent = $('withdraw').value === '4' ? `${money(withdraw)}, all of it less a fee` : money(withdraw);
  $('wait-out').textContent = waitText;
  $('exit-options').hidden = route === 'inside';

  $('result').dataset.level = count === null || misled || count >= 8 ? 'good' : count >= 3 ? 'fair' : 'bad';
  $('count').textContent = count === null ? 'Nothing to trace'
    : exposed ? 'The watcher knows it’s you'
    : misled ? `The watcher suspects ${count === 1 ? 'someone else' : `${count} other people`}` : `The watcher is left with ${count} possible deposits`;
  $('reason').textContent = misled ? REASONS.misled : REASONS[clue];
  const total = POOL.length + 1;
  $('crowd').replaceChildren(...Array.from({ length: total }, (_, index) => element('span', undefined, index < (count ?? total) ? 'person' : 'person out')));
}
$('plan').addEventListener('input', drawPlan);

// Part 3: the real pool. Asks a public node only when the button is pressed.
const NODES = ['https://bsc-dataseed.bnbchain.org', 'https://bsc-rpc.publicnode.com'];
const FORWARDER = '0x4902fDf89CaA9F5957892367FE6ef2fa65Daa607';
const TOKENS = [['USDT', '0x55d398326f99059fF775485246999027B3197955'], ['USDC', '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d']];

async function readPool(node) {
  const calls = TOKENS.map(([, to], id) => ({ jsonrpc: '2.0', id, method: 'eth_call', params: [{ to, data: `0x70a08231${FORWARDER.slice(2).toLowerCase().padStart(64, '0')}` }, 'latest'] }));
  const response = await fetch(node, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(calls), signal: AbortSignal.timeout(10_000) });
  const answers = await response.json();
  return TOKENS.map(([symbol], id) => {
    const { result } = answers.find((entry) => entry.id === id);
    return `${Math.round(Number(BigInt(result) / 10n ** 16n) / 100).toLocaleString('en-US')} ${symbol}`; // both have 18 decimals on BSC
  });
}

$('load-pool').addEventListener('click', async () => {
  $('load-pool').disabled = true;
  $('pool').textContent = 'Checking…';
  try {
    const amounts = await readPool(NODES[0]).catch(() => readPool(NODES[1]));
    $('pool').textContent = `AnomaPay holds ${amounts.join(' and ')} on BNB Smart Chain right now. If your deposit would be a large part of that, wait until the pool grows or use a smaller amount.`;
  } catch {
    $('pool').textContent = 'The BNB Chain nodes didn’t answer. Try again in a moment.';
  }
  $('load-pool').disabled = false;
});

drawRound();
drawPlan();
