// What a stranger can work out from the public side of a shielded pool.
//
// AnomaPay's forwarder contract announces every deposit as Wrapped(token, from, amount) and every
// withdrawal as Unwrapped(token, to, amount). Payments inside the pool announce neither side nor
// amount. So a watcher has two public lists and tries to connect them.

export const HOUR = 1;
export const DAY = 24;

// A withdrawal is a little smaller than its deposit, because of fees.
const FEE_ROOM = 0.01;
const isClose = (deposit, withdrawn) => withdrawn <= deposit && withdrawn >= deposit * (1 - FEE_ROOM);

// Returns the deposits a withdrawal could have come from, and the clue that narrowed them down.
export function suspects(deposits, { amount, to, time }) {
  const earlier = deposits.filter((deposit) => deposit.time < time);
  const sameAddress = earlier.filter(({ from }) => from === to);
  if (sameAddress.length) return { clue: 'address', found: sameAddress };
  const sameAmount = earlier.filter((deposit) => isClose(deposit.amount, amount));
  if (sameAmount.length) return { clue: 'amount', found: sameAmount };
  return { clue: 'size', found: earlier.filter((deposit) => deposit.amount >= amount) };
}

// Made-up deposits over ten days, in hours from the start. Round amounts are common, as in real life.
export const POOL = [
  [2, 100], [7, 50], [11, 200], [19, 73.2], [26, 100], [31, 500], [38, 25], [44, 100], [52, 1000], [57, 50],
  [63, 310], [70, 200], [80, 100], [88, 1249.99], [97, 50], [104, 100], [112, 500], [121, 200], [133, 20], [140, 100],
  [151, 50], [160, 500], [172, 100], [181, 1000], [190, 200], [205, 100], [214, 50], [228, 500],
].map(([time, amount], index) => ({ time, amount, from: `stranger-${index}` }));

export const MY_DEPOSIT_TIME = 74;

// plan: { deposit, route: 'inside' | 'new' | 'same', withdraw, wait } with wait in hours.
export function judge(plan) {
  const mine = { time: MY_DEPOSIT_TIME, amount: plan.deposit, from: 'me' };
  if (plan.route === 'inside') return { clue: 'none', count: null, exposed: false, misled: false };
  const deposits = [...POOL, mine];
  const withdrawal = { amount: plan.withdraw, to: plan.route === 'same' ? 'me' : 'new', time: MY_DEPOSIT_TIME + plan.wait };
  const { clue, found } = suspects(deposits, withdrawal);
  const misled = !found.includes(mine);
  return { clue, count: found.length, exposed: found.length === 1 && !misled, misled };
}

// The watcher's puzzles. `answer` is the index of the deposit, or null when nobody can tell.
export const ROUNDS = [
  {
    deposits: [['Mon 09:12', '0x3f…a1', 100], ['Mon 11:40', '0x77…0b', 487.35], ['Mon 16:05', '0xc2…9e', 100], ['Tue 08:30', '0x1d…44', 250]],
    withdrawals: [['Tue 14:05', '0x91…c4', 486.9]],
    answer: 1,
    why: 'Only one deposit is close to 486.90. The new address didn’t help, because the amount gave it away.',
  },
  {
    deposits: [['Wed 10:01', '0x5a…72', 100], ['Wed 12:48', '0xe8…3d', 100], ['Wed 15:20', '0x0c…f6', 100], ['Wed 19:33', '0xb4…18', 50]],
    withdrawals: [['Fri 09:15', '0x0c…f6', 60]],
    answer: 2,
    why: 'The same address appears on both sides. That connects them, whatever the amount.',
  },
  {
    deposits: [['Sat 08:22', '0x29…5c', 100], ['Sat 13:09', '0xd1…e7', 340], ['Sat 17:54', '0x6b…90', 200], ['Sun 10:37', '0xf3…2a', 100]],
    withdrawals: [['Sun 11:02', '0x48…bd', 170], ['Sun 11:09', '0xa7…16', 169.2]],
    answer: 1,
    why: 'Two withdrawals minutes apart add up to 339.20, just under one deposit. Splitting only helps if you also spread it over time.',
  },
  {
    deposits: [['Mon 07:45', '0x8e…d3', 100], ['Mon 18:16', '0x12…6f', 100], ['Tue 12:30', '0xca…84', 100], ['Wed 09:58', '0x54…b9', 100]],
    withdrawals: [['Thu 16:40', '0x9d…07', 99.7]],
    answer: null,
    why: 'Four deposits fit equally well, and the address is new. The watcher is stuck. This is what you want your own payment to look like.',
  },
];
