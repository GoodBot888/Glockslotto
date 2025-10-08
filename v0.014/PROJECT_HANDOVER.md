## Glockslotto – Project Handover (as of current session)

### Overview
- Goal: Real on-chain Solana lottery with self-administering flow (lottery account, PDA-based tickets, draw, check, claim) and a web frontend usable globally.
- Current focus: Make full PDA/ticket system work without relying on Anchor client libs, then move to a proper Anchor program deployment for persistent, verifiable on-chain state.

### Key Files
- `v0.013/real-lottery-frontend.html`: Main frontend (wallet connect, lottery start, buy ticket, partial PDA logic, fallbacks, polyfills, diagnostics).
- `lottery-config.json`: Holds programId, lotteryAddress, network info (devnet). Consumed by frontend.
- Anchor program (server-side) exists conceptually (`programs/glockslotto/src/lib.rs`) but is not deployed from this machine yet.

### What Works Right Now
- Wallet connect (Phantom-focused; Firefox fixes and timeouts included).
- Devnet connection via `https://api.devnet.solana.com`.
- “Start lottery” creates/uses a lottery address in the UI and sends a small SOL txn to exercise wallet signing (no Anchor instruction yet).
- “Buy ticket”:
  - PDA derivation for a ticket address is computed client-side.
  - If PDA instruction path fails, fallback performs a real SOL transfer to the lottery address (0.001 SOL default). This is confirmed on-chain (devnet).
  - Compatibility send/sign block supports different Phantom variants (`signAndSendTransaction`, `sendTransaction`, `signTransaction`).

### What Is Partially Implemented
- Buffer polyfill and `Uint8Array.writeUInt32LE` exist and are used for manual instruction data encoding.
- Manual instruction builders exist for create/draw/buy but the program-side discriminators and account metas are not enforced end-to-end (no deployed Anchor program to receive them).
- Experimental on-chain ticket account attempt:
  - Creates a new small account (100 bytes), attempts to write ticket data directly, and signs with both wallet and the new account (partial sign followed by send).
  - This path currently hits Signature verification issues when combining wallet signatures and the new Keypair in some wallets/environments.

### What Does NOT Meet Requirements Yet
- Persistent, program-owned PDA ticket accounts with selected numbers stored under a real deployed program.
- On-chain draw, check, and claim via program instructions.
- Secure escrow/jackpot accounting under program authority.

### Known Issues Seen in Console
- Buffer/Uint8Array method issues were fixed by polyfills, but older cached resources may still show: `Buffer is not defined` or `writeUInt32LE is not a function`. Hard refresh resolves.
- `Blob.encode[lamports] requires (length 8) Uint8Array as src`: Avoided by using manual transfer instruction or by letting wallet handle transaction assembly. This was mitigated.
- `Signature verification failed` on the path that tries to create and write to an ad-hoc account without a custom program. Cause: multi-signer flow in browser wallets can be brittle when mixing wallet signature + local Keypair for a SystemProgram-only “data write” (not supported without a custom program owner).

### Current Behavior (Truth Source)
- Tickets: Fallback path purchases a ticket by transferring SOL and records local metadata (and ticket PDA for reference). This is not a permanent global truth. The attempt to store ticket data directly into a System-owned account is not a durable solution and triggers signature issues.
- Fees: The 0.001 SOL ticket price goes directly to the lottery address displayed in the UI (i.e., the “jackpot” account in the current prototype).

### Two Clear Paths Forward
1) Fast interim (no custom program): Memo Program-backed ticket receipts
   - For each ticket purchase, add a Memo instruction containing JSON: `{lottery, buyer, numbers, timestamp}` signed by the buyer.
   - Pros: immutable, on-chain, globally viewable via explorers/indexers; easy to implement now; unblocks worldwide usage proof.
   - Cons: not program-readable state; prize logic and validation require an off-chain indexer or server to parse memos.

2) Proper solution (recommended): Deploy the Anchor program and wire PDAs
   - Steps:
     - Install Rust, Solana CLI, and Anchor.
     - Build and deploy `programs/glockslotto` to devnet.
     - Record `programId` in `lottery-config.json`.
     - Implement on-chain accounts:
       - Lottery PDA: authority, status, jackpot_amount, price, draw state, winning numbers.
       - Ticket PDA: lottery, player, selected numbers, created_at, match_count, is_winner, prize_claimed.
     - Implement instructions:
       - create_lottery, buy_ticket (creates ticket PDA, takes SOL into escrow), draw_numbers/fulfill_draw, check_ticket, claim_prize (CPI transfer from escrow with PDA signer seeds).
     - Update frontend to call real instructions (replace manual instruction encoders with confirmed IDL discriminators and proper account metas).
   - Pros: fully self-administering, verifiable, prize distribution on-chain.
   - Cons: requires toolchain and a clean deploy.

### Actionable Next Steps (Recommended Order)
1. Short-term usability (optional quick win):
   - Add Memo instruction on ticket purchase to make receipts on-chain and globally visible immediately.
   - Surface memo/tx signature in UI; add a simple “view on explorer” link.

2. Anchor deployment:
   - Set up environment:
     - Install Rust (stable), Solana CLI (matching Anchor), and Anchor CLI.
     - `solana config set --url https://api.devnet.solana.com`.
   - In repo root:
     - `anchor build` then `anchor deploy`.
     - Capture `programId` and update `lottery-config.json`.
   - Verify IDL export and serve it to frontend.
   - Switch frontend calls from manual encoders to program instructions per IDL (buy_ticket, check_ticket, claim_prize, etc.).
   - Remove interim/fallback local ticket storage path once PDAs confirm.

### Dev/Run Notes
- Local server: Previously used a small Node server (`serve-config.js`), but logs show it’s missing when run from repo root. Options:
  - Use VS Code Live Server on `v0.013/` directory.
  - Or simple Python server from `v0.013/`:
    - `cd v0.013`
    - `python -m http.server 3001` (or `py -m http.server 3001` on Windows)
  - Then open: `http://localhost:3001/real-lottery-frontend.html`
- Caching: Ensure `lottery-config.json` is served with no/low cache in production to allow quick config updates.

### Frontend Implementation Highlights
- Wallet compatibility: tries `signAndSendTransaction`, then `sendTransaction`, then `signTransaction` + `sendRawTransaction`.
- Buffer polyfill: provides `Buffer.from`, `Buffer.alloc`, and patches `Uint8Array.prototype.writeUInt32LE`.
- PDA derivation shown for ticket addresses, but real creation/ownership must be done by the deployed program.
- Manual instruction encoders exist; they will need alignment with the real IDL discriminators/buffers after deployment.

### Open TODOs for Next Instance
- Deploy Anchor program to devnet and update `lottery-config.json` with the real `programId`.
- Replace manual/fallback flows with real program instructions via IDL and Anchor or @solana/web3.js custom instruction encoding (using true discriminators).
- Implement on-chain escrow and prize payouts from a PDA escrow account with signer seeds.
- Add on-chain draw + VRF (or trusted authority) path; then `check_ticket` and `claim_prize` instruction wiring.
- Optional: Add Memo receipts immediately for global discoverability until full program storage is live.

### Known Addresses (devnet)
- Lottery address currently shown in UI during runs (example from logs): `Gu7q5CxKAE9KmL4EhS2zhnv5hnFwg3c5xjMP57JVcyam` (ephemeral placeholder; will be replaced by on-chain PDA after program deploy).

### Final Notes for the Next Instance
- Prioritize deploying the Anchor program and switching the frontend to real program accounts to meet “self-administering” requirement.
- If immediate global visibility is needed before that, add Memo instruction receipts on each ticket purchase (fast, no-tooling step).


