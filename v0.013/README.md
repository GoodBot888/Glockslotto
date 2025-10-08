# 🎰 GlocksLotto

A decentralized lottery built on Solana where players pick their own numbers and win based on matching the drawn numbers. Uses your custom SOL token for all transactions.

## Features

- **Number Selection**: Players pick 6 numbers from 1-49
- **Fair Drawing**: Uses verifiable randomness (VRF) for number drawing
- **Multiple Prize Tiers**: Different prizes for different match counts
- **Decentralized**: Built on Solana blockchain
- **Custom Token**: Uses your own SOL token for all transactions
- **Web Interface**: User-friendly frontend for playing

## Prize Structure

- **6/6 matches**: 80% of jackpot
- **5/6 matches**: 10% of jackpot  
- **4/6 matches**: 5% of jackpot
- **3/6 matches**: 2% of jackpot

## Project Structure

```
GlocksLotto/
├── programs/
│   └── glockslotto/
│       ├── src/
│       │   └── lib.rs          # Main Anchor program
│       └── Cargo.toml          # Rust dependencies
├── client/
│   ├── lottery-client.ts       # TypeScript client library
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── index.html              # Web interface
│   └── app.js                  # Frontend JavaScript
├── Anchor.toml                 # Anchor configuration
├── package.json                # Node.js dependencies
└── README.md
```

## Prerequisites

Before running this project, you need to install:

1. **Rust** - [Install Rust](https://rustup.rs/)
2. **Solana CLI** - [Install Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools)
3. **Anchor Framework** - [Install Anchor](https://www.anchor-lang.com/docs/installation)
4. **Node.js** - [Install Node.js](https://nodejs.org/)
5. **Your Custom SOL Token** - You need to have created a custom SOL token mint

## Token Setup

1. **Token Configuration**: Your token mint address `22tekTgH5gP8Cvd5LcwKfj1ohmsgPBqFHrFrmCQtpump` is already configured in `token-config.json`.

2. **Token Requirements**: 
   - Players need to have your custom token to buy lottery tickets
   - Winners receive prizes in your custom token
   - All token transfers use SPL Token program
   - Associated Token Accounts (ATAs) are automatically handled

## Installation

1. Clone or navigate to the project directory:
```bash
cd "C:\Users\e9400155\Documents\Work\Glockslotto"
```

2. Install dependencies:
```bash
npm install
cd client && npm install
```

3. Build the Anchor program:
```bash
anchor build
```

## Usage

### Running the Web Interface

1. Start a local web server in the frontend directory:
```bash
cd frontend
python -m http.server 3000
```

2. Open your browser and go to `http://localhost:3000`

3. The interface allows you to:
   - Connect a wallet (demo mode uses generated keypair)
   - Select 6 numbers from 1-49
   - Buy lottery tickets
   - View lottery information
   - Check results and claim prizes

### Using the TypeScript Client

```typescript
import { LotteryClient } from './client/lottery-client';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
const wallet = Keypair.generate(); // In production, load from wallet
const tokenMint = new PublicKey('22tekTgH5gP8Cvd5LcwKfj1ohmsgPBqFHrFrmCQtpump'); // Your custom token

const client = new LotteryClient(
    new PublicKey('GlocksLotto1111111111111111111111111111111111'),
    connection,
    wallet,
    tokenMint
);

// Create lottery (ticket price in token units)
await client.createLottery(1000000000, 6, 49, 10000); // 1 token = 1000000000 units

// Buy ticket
await client.buyTicket([7, 14, 23, 31, 42, 49]);

// Draw numbers
await client.drawNumbers();

// Check ticket
await client.checkTicket(wallet.publicKey);

// Claim prize if winner
await client.claimPrize(wallet.publicKey);
```

## Development

### Testing

Run the Anchor test suite:
```bash
anchor test
```

### Deploying

Deploy to devnet:
```bash
anchor deploy --provider.cluster devnet
```

Deploy to mainnet:
```bash
anchor deploy --provider.cluster mainnet
```

## Smart Contract Details

### Key Accounts

- **Lottery**: Stores lottery configuration and state (includes token mint)
- **Ticket**: Stores individual player tickets and results
- **Escrow Token Account**: Holds token payments until payout
- **Player Token Accounts**: Individual player token balances

### Key Functions

- `create_lottery()`: Initialize a new lottery round
- `buy_ticket()`: Purchase a ticket with selected numbers
- `draw_numbers()`: Request random number generation
- `fulfill_draw()`: Process VRF callback with winning numbers
- `check_ticket()`: Compare player numbers with winning numbers
- `claim_prize()`: Transfer prize to winner

### Security Features

- Input validation for number selection
- Duplicate number prevention
- Prize calculation based on match count
- One-time prize claiming
- PDA-based account structure

## VRF Integration

For production use, integrate with:

- **Chainlink VRF**: Industry-standard verifiable randomness
- **Switchboard**: Solana-native oracle network

Example Chainlink VRF integration:
```rust
// In fulfill_draw function
let vrf_request = VrfRequest {
    // VRF configuration
};
// Process VRF callback
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Disclaimer

This is a demonstration project. For production use:
- Implement proper VRF integration
- Add comprehensive testing
- Consider regulatory compliance
- Implement proper security audits
- Add fee structures and operational costs

## Support

For questions or issues:
- Create an issue on GitHub
- Check the Solana documentation
- Review Anchor framework docs

