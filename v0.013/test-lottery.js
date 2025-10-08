// Test script to verify the lottery configuration and setup
const fs = require('fs');

async function testLotterySetup() {
    try {
        console.log('🧪 Testing GlocksLotto Setup...\n');
        
        // Check if configuration file exists
        if (fs.existsSync('lottery-config.json')) {
            const config = JSON.parse(fs.readFileSync('lottery-config.json', 'utf8'));
            console.log('✅ Configuration file found:');
            console.log(`   Program ID: ${config.programId}`);
            console.log(`   Lottery Address: ${config.lotteryAddress}`);
            console.log(`   Token Mint: ${config.tokenMint}`);
            console.log(`   Network: ${config.network}`);
            console.log(`   Deployed: ${config.deployed}`);
        } else {
            console.log('❌ Configuration file not found');
            return false;
        }
        
        // Check if frontend file exists
        if (fs.existsSync('real-lottery-frontend.html')) {
            console.log('✅ Real lottery frontend found');
        } else {
            console.log('❌ Real lottery frontend not found');
            return false;
        }
        
        // Check if Anchor program exists
        if (fs.existsSync('programs/glockslotto/src/lib.rs')) {
            console.log('✅ Anchor program source found');
        } else {
            console.log('❌ Anchor program source not found');
            return false;
        }
        
        // Check if client library exists
        if (fs.existsSync('client/lottery-client.ts')) {
            console.log('✅ TypeScript client library found');
        } else {
            console.log('❌ TypeScript client library not found');
            return false;
        }
        
        console.log('\n🎉 All components are ready!');
        console.log('\n📋 Next Steps:');
        console.log('1. Open real-lottery-frontend.html in your browser');
        console.log('2. Install Phantom or Solflare wallet');
        console.log('3. Connect to Solana devnet');
        console.log('4. Get devnet SOL from faucet: https://faucet.solana.com/');
        console.log('5. Test the lottery functionality');
        
        console.log('\n⚠️  Important Notes:');
        console.log('- This uses REAL SOL transactions on devnet');
        console.log('- Each ticket costs 0.1 SOL + transaction fees');
        console.log('- Make sure you have enough devnet SOL');
        console.log('- All transactions are recorded on-chain');
        
        return true;
        
    } catch (error) {
        console.error('❌ Test failed:', error);
        return false;
    }
}

// Run the test
if (require.main === module) {
    testLotterySetup().catch(console.error);
}

module.exports = { testLotterySetup };
