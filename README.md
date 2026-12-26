# Blend In

A three-minute game that teaches people to make private payments well.

**Play:** https://mrbuho-o.github.io/blend-in/ · **Video:** [pitch.mp4](https://mrbuho-o.github.io/blend-in/docs/pitch.mp4)

![A withdrawal of 486.90 USDT beside four possible deposits](docs/app.png)

[AnomaPay](https://anomapay.app/) hides who pays whom, and how much, inside its pool. Moving money in and out of the pool is public. Someone who deposits 487.35 USDT and withdraws 486.90 the next day has hidden very little, even with a new wallet. The technology worked, but nobody told them.

Blend In is for people about to make their first private payment. It was built for the AnomaPay track of the BNB Chain Privacy Hackathon.

## How it works

1. **Be the watcher.** Four short puzzles show how amounts, reused addresses and timing connect a withdrawal to a deposit. In the last one, nobody can tell.
2. **Hide your own.** You choose an amount, a route and a waiting time. The game shows how many of the 29 deposits could be yours, and why.
3. **Make a real one.** Five habits to use in AnomaPay, and a button that shows how much the real pool holds on BNB Smart Chain.

It runs on a phone, needs no wallet or account, and stores nothing.

## What is real and what is made up

| Part | Source |
|---|---|
| What is public and what is hidden | AnomaPay's [privacy guarantees](https://docs.anoma.net/anoma-pay-privacy-guarantees) and the `Wrapped(token, from, amount)` and `Unwrapped(token, to, amount)` events in its [forwarder contract](https://github.com/anoma/anomapay-erc20-forwarder) |
| Pool size | Read live from BNB Smart Chain when you press the button. Forwarder `0x4902fDf89CaA9F5957892367FE6ef2fa65Daa607` |
| Deposits, addresses and puzzles | Made up |

## How the watcher thinks

The rules are in [src/model.js](src/model.js), about 30 lines:

1. A withdrawal to an address that also deposited belongs to that address.
2. Otherwise, keep earlier deposits within 1% above the withdrawn amount, which leaves room for a fee.
3. If there are none, keep every earlier deposit that was large enough.

Real watchers can do more. They can add up several deposits, follow gas payments, and use information from outside the chain. The game says so, and calls a good result better, not safe.

## Run it

Serve the folder with any static server, for example `python -m http.server`. There is no build step and there are no dependencies. Run the tests with `node --test`.

The pool button asks a public BNB Chain node, which sees your IP address. Nothing else leaves the page.

## Next

- Show the same check inside a wallet, just before a deposit or withdrawal is signed.
- Use the pool's real, aggregated deposit amounts instead of made-up ones.
- Translations.

Blend In is an independent project and isn't affiliated with Anoma. It was built with AI assistance. MIT licensed.
