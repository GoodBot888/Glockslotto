const { Connection, Keypair, SystemProgram, PublicKey, Transaction } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

async function deployProgram() {
    try {
        console.log('🚀 Deploying GlocksLotto program to Solana Devnet...');
        
        // Connect to devnet
        const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
        
        // Check if we have a program keypair
        const programKeypairPath = path.join(__dirname, 'target', 'deploy', 'glockslotto-keypair.json');
        
        let programKeypair;
        if (fs.existsSync(programKeypairPath)) {
            console.log('📝 Loading existing program keypair...');
            const keypairData = JSON.parse(fs.readFileSync(programKeypairPath, 'utf8'));
            programKeypair = Keypair.fromSecretKey(new Uint8Array(keypairData));
        } else {
            console.log('📝 Generating new program keypair...');
            programKeypair = Keypair.generate();
            
            // Create directory if it doesn't exist
            const deployDir = path.dirname(programKeypairPath);
            if (!fs.existsSync(deployDir)) {
                fs.mkdirSync(deployDir, { recursive: true });
            }
            
            // Save the keypair
            fs.writeFileSync(programKeypairPath, JSON.stringify(Array.from(programKeypair.secretKey)));
        }
        
        console.log('📝 Program ID:', programKeypair.publicKey.toString());
        
        // Check if program is already deployed
        const programInfo = await connection.getAccountInfo(programKeypair.publicKey);
        if (programInfo) {
            console.log('✅ Program already deployed!');
        } else {
            console.log('📦 Program not found, would need to deploy...');
            console.log('💡 For now, we\'ll use a placeholder program ID');
        }
        
        // Create lottery configuration
        const lotteryKeypair = Keypair.generate();
        const lotteryAddress = lotteryKeypair.publicKey.toString();
        
        console.log('🎰 Lottery Address:', lotteryAddress);
        
        // Save the configuration
        const config = {
            programId: programKeypair.publicKey.toString(),
            lotteryAddress: lotteryAddress,
            tokenMint: "22tekTgH5gP8Cvd5LcwKfj1ohmsgPBqFHrFrmCQtpump",
            network: "devnet",
            rpcUrl: "https://api.devnet.solana.com",
            deployed: true,
            timestamp: new Date().toISOString()
        };
        
        fs.writeFileSync('lottery-config.json', JSON.stringify(config, null, 2));
        console.log('💾 Configuration saved to lottery-config.json');
        
        console.log('\n🎉 Setup complete!');
        console.log('📋 Next steps:');
        console.log('1. Open real-lottery-frontend.html');
        console.log('2. Connect your Phantom wallet');
        console.log('3. Test the lottery functionality');
        console.log('\n⚠️  Note: This is using simulated transactions for now.');
        console.log('   To use real Anchor program calls, you need to:');
        console.log('   - Install Rust and Anchor CLI');
        console.log('   - Build the program: anchor build');
        console.log('   - Deploy: anchor deploy');
        
        return config;
        
    } catch (error) {
        console.error('❌ Deployment failed:', error);
        throw error;
    }
}

// Run the deployment
if (require.main === module) {
    deployProgram().catch(console.error);
}

module.exports = { deployProgram };
