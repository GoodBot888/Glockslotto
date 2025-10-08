// Simple script to create a devnet token using web3.js
const { Connection, Keypair, PublicKey, SystemProgram } = require('@solana/web3.js');
const { createMint, createAccount, mintTo, getAccount } = require('@solana/spl-token');

async function createDevnetToken() {
    try {
        console.log('🚀 Creating devnet GLOCK token...');
        
        // Connect to devnet
        const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
        
        // Generate a new keypair for the token mint
        const mintKeypair = Keypair.generate();
        
        console.log('📝 Token Mint Address:', mintKeypair.publicKey.toString());
        
        // Create the token mint
        const mint = await createMint(
            connection,
            mintKeypair, // payer
            mintKeypair.publicKey, // mint authority
            null, // freeze authority (null = no freeze)
            9 // decimals
        );
        
        console.log('✅ Token created successfully!');
        console.log('🪙 Mint Address:', mint.toString());
        
        // Generate a wallet to receive tokens
        const wallet = Keypair.generate();
        console.log('👛 Wallet Address:', wallet.publicKey.toString());
        
        // Create token account for the wallet
        const tokenAccount = await createAccount(
            connection,
            mintKeypair, // payer
            mint, // mint
            wallet.publicKey // owner
        );
        
        console.log('💳 Token Account:', tokenAccount.toString());
        
        // Mint 1 billion tokens to the wallet
        const mintAmount = 1000000000; // 1 billion tokens
        await mintTo(
            connection,
            mintKeypair, // payer
            mint, // mint
            tokenAccount, // destination
            mintKeypair, // authority
            mintAmount // amount
        );
        
        console.log('🎉 Successfully minted', mintAmount, 'tokens!');
        
        // Save the important addresses
        const tokenInfo = {
            mintAddress: mint.toString(),
            walletAddress: wallet.publicKey.toString(),
            tokenAccount: tokenAccount.toString(),
            amount: mintAmount
        };
        
        console.log('\n📋 Token Information:');
        console.log(JSON.stringify(tokenInfo, null, 2));
        
        return tokenInfo;
        
    } catch (error) {
        console.error('❌ Error creating token:', error);
        throw error;
    }
}

// Run the function
createDevnetToken().catch(console.error);
