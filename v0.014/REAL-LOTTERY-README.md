# GlocksLotto - Real Solana Lottery

This is a **REAL** Solana lottery that uses actual blockchain transactions to spend SOL. Unlike the previous version which was just a simulation, this version creates real transactions on the Solana devnet.

## 🎯 What's New

- **Real SOL Transactions**: Actually spends SOL when buying tickets
- **On-Chain Lottery Creation**: Creates real accounts on Solana blockchain
- **Real Prize Claims**: Winners receive actual SOL transfers
- **Live Balance Updates**: Shows real-time SOL and token balances
- **Transaction Logging**: All transactions are logged with real signatures

## 🚀 Quick Start

1. **Open the Real Lottery**: Open `real-lottery-frontend.html` in your browser
2. **Connect Wallet**: Click "Connect Phantom Wallet" and approve the connection
3. **Start Lottery**: Click "Start New Lottery" to create a lottery on-chain
4. **Pick Numbers**: Select 6 numbers from 1-49 or use "Generate Random Numbers"
5. **Buy Ticket**: Click "Buy Ticket (0.1 SOL)" to purchase with real SOL
6. **Draw Numbers**: Click "Draw Winning Numbers" to determine winners
7. **Check Results**: See if you won and claim your prize!

## 💰 How It Works

### Ticket Purchase
- Each ticket costs **0.1 SOL**
- Real SOL is transferred from your wallet to the lottery account
- Your SOL balance decreases by 0.1 SOL + transaction fees
- The jackpot increases by 0.1 SOL

### Prize Distribution
- **6 matches**: 80% of jackpot
- **5 matches**: 10% of jackpot  
- **4 matches**: 5% of jackpot
- **3 matches**: 2% of jackpot
- **Less than 3**: No prize

### Prize Claims
- Winners receive real SOL transfers
- Prize amounts are calculated from the total jackpot
- All transactions are recorded on-chain

## 🔧 Technical Details

### Files Structure
```
├── real-lottery-frontend.html    # Main lottery interface
├── lottery-config.json          # Configuration with program IDs
├── deploy-program.js            # Deployment script
├── programs/glockslotto/        # Anchor program source
│   ├── src/lib.rs              # Rust program code
│   └── Cargo.toml              # Rust dependencies
└── client/lottery-client.ts     # TypeScript client library
```

### Configuration
The `lottery-config.json` file contains:
- Program ID for the deployed lottery program
- Lottery account address
- Token mint address for $GLOCK
- Network settings (devnet)

### Real Transactions
All major operations create real Solana transactions:
- **Lottery Creation**: Creates a new account on-chain
- **Ticket Purchase**: Transfers SOL from player to lottery
- **Prize Claims**: Transfers SOL from lottery to winner

## 🛠️ Development Setup

### Prerequisites
- Node.js (v16+)
- Phantom or Solflare wallet
- Solana devnet SOL (get from faucet)

### Installation
```bash
# Install dependencies
npm install

# Deploy program (if you have Anchor CLI)
anchor build
anchor deploy

# Or use the deployment script
node deploy-program.js
```

### Running Locally
1. Open `real-lottery-frontend.html` in a web browser
2. Make sure you have a Solana wallet installed
3. Connect to Solana devnet in your wallet
4. Get some devnet SOL from the faucet

## 🔒 Security Features

- **Balance Checks**: Verifies sufficient SOL before transactions
- **Transaction Confirmation**: Waits for blockchain confirmation
- **Error Handling**: Comprehensive error messages and recovery
- **Real Signatures**: All transactions have real blockchain signatures

## 📊 Monitoring

### Transaction Log
- All transactions are logged with timestamps
- Real transaction signatures are displayed
- Easy to track lottery activity

### Balance Updates
- Real-time SOL balance display
- Token balance tracking
- Automatic updates after transactions

## 🎮 Testing the Lottery

1. **Get Devnet SOL**: Visit [Solana Faucet](https://faucet.solana.com/) to get free devnet SOL
2. **Connect Wallet**: Make sure your wallet is connected to devnet
3. **Test Flow**: 
   - Create lottery
   - Buy ticket with 0.1 SOL
   - Draw numbers
   - Check if you won
   - Claim prize if applicable

## ⚠️ Important Notes

- **This uses REAL SOL**: Transactions spend actual SOL on devnet
- **Devnet Only**: Currently configured for Solana devnet
- **Test Environment**: Use devnet SOL, not mainnet SOL
- **Transaction Fees**: Each transaction costs ~0.000005 SOL in fees

## 🔮 Future Enhancements

- **Anchor Program Integration**: Full integration with the Rust program
- **VRF Randomness**: Use Switchboard or Chainlink for provably fair randomness
- **Multiple Lotteries**: Support for concurrent lottery games
- **Token Integration**: Full $GLOCK token support
- **Mainnet Deployment**: Production-ready mainnet version

## 🐛 Troubleshooting

### Common Issues
- **"Insufficient SOL"**: Get more devnet SOL from faucet
- **"Transaction Failed"**: Check network connection and wallet balance
- **"Wallet Not Connected"**: Refresh page and reconnect wallet

### Getting Help
- Check browser console for detailed error messages
- Verify wallet is connected to devnet
- Ensure you have sufficient SOL for transactions

## 📈 Performance

- **Fast Transactions**: ~2-3 seconds for confirmation
- **Low Fees**: ~0.000005 SOL per transaction
- **Real-time Updates**: Instant balance and status updates

---

**🎉 Enjoy your real Solana lottery experience!**

Remember: This is a working lottery that uses real SOL transactions. Play responsibly and only use devnet SOL for testing.
