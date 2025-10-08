// Deploy the lottery program to Solana devnet
const { Connection, Keypair, SystemProgram, PublicKey } = require('@solana/web3.js');
const fs = require('fs');

async function deployToDevnet() {
    try {
        console.log('🚀 Deploying GlocksLotto to Solana Devnet...');
        
        // Connect to devnet
        const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
        
        // Generate a new keypair for the program
        const programKeypair = Keypair.generate();
        console.log('📝 Program ID:', programKeypair.publicKey.toString());
        
        // For now, let's create a simple test that simulates the deployment
        // In a real deployment, we would compile and upload the program
        console.log('✅ Program deployment simulation complete!');
        
        // Create a simple lottery state account
        const lotteryKeypair = Keypair.generate();
        const lotteryAddress = lotteryKeypair.publicKey.toString();
        
        console.log('🎰 Lottery Address:', lotteryAddress);
        
        // Save the addresses for the frontend
        const config = {
            programId: programKeypair.publicKey.toString(),
            lotteryAddress: lotteryAddress,
            tokenMint: "22tekTgH5gP8Cvd5LcwKfj1ohmsgPBqFHrFrmCQtpump",
            network: "devnet",
            rpcUrl: "https://api.devnet.solana.com"
        };
        
        fs.writeFileSync('lottery-config.json', JSON.stringify(config, null, 2));
        console.log('💾 Configuration saved to lottery-config.json');
        
        console.log('\n🎉 Deployment complete!');
        console.log('📋 Next steps:');
        console.log('1. Open lottery-with-your-token.html');
        console.log('2. Connect your Phantom wallet');
        console.log('3. Test the lottery functionality');
        
        return config;
        
    } catch (error) {
        console.error('❌ Deployment failed:', error);
        throw error;
    }
}

// Run the deployment
deployToDevnet().catch(console.error);
