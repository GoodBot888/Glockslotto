import { Program, AnchorProvider, BN } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress, createAssociatedTokenAccountInstruction } from "@solana/spl-token";

// IDL interface - this would be generated from the Anchor program
export interface LotteryProgram {
  methods: {
    createLottery(
      ticketPrice: BN,
      numbersPerTicket: number,
      numberRange: number,
      endsAtSlot: BN
    ): any;
    buyTicket(playerNumbers: number[]): any;
    drawNumbers(): any;
    fulfillDraw(randomness: number[]): any;
    checkTicket(): any;
    claimPrize(): any;
  };
  account: {
    lottery: any;
    ticket: any;
  };
}

export class LotteryClient {
    private program: Program<LotteryProgram>;
    private connection: Connection;
    private wallet: Keypair;
    private tokenMint: PublicKey;

    constructor(programId: PublicKey, connection: Connection, wallet: Keypair, tokenMint: PublicKey) {
        this.connection = connection;
        this.wallet = wallet;
        this.tokenMint = tokenMint;
        const provider = new AnchorProvider(connection, {
            publicKey: wallet.publicKey,
            signTransaction: wallet.signTransaction,
            signAllTransactions: wallet.signAllTransactions,
        }, {});
        this.program = new Program({} as any, programId, provider);
    }

    async createLottery(
        ticketPrice: number, // in SOL
        numbersPerTicket: number = 6,
        numberRange: number = 49,
        durationSlots: number = 10000
    ) {
        const endsAtSlot = (await this.connection.getSlot()) + durationSlots;
        const ticketPriceLamports = Math.floor(ticketPrice * 1e9);

        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        return await this.program.methods
            .createLottery(
                new BN(ticketPriceLamports),
                numbersPerTicket,
                numberRange,
                new BN(endsAtSlot)
            )
            .accounts({
                lottery: lotteryPda,
                authority: this.wallet.publicKey,
                tokenMint: this.tokenMint,
                systemProgram: SystemProgram.programId,
            })
            .rpc();
    }

    async buyTicket(playerNumbers: number[]) {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        const [ticketPda] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("ticket"),
                lotteryPda.toBuffer(),
                this.wallet.publicKey.toBuffer()
            ],
            this.program.programId
        );

        // Get player's token account
        const playerTokenAccount = await getAssociatedTokenAddress(
            this.tokenMint,
            this.wallet.publicKey
        );

        // Get escrow token account (lottery PDA owns this)
        const escrowTokenAccount = await getAssociatedTokenAddress(
            this.tokenMint,
            lotteryPda
        );

        return await this.program.methods
            .buyTicket(playerNumbers)
            .accounts({
                lottery: lotteryPda,
                ticket: ticketPda,
                payer: this.wallet.publicKey,
                playerTokenAccount: playerTokenAccount,
                escrowTokenAccount: escrowTokenAccount,
                tokenProgram: TOKEN_PROGRAM_ID,
                systemProgram: SystemProgram.programId,
            })
            .rpc();
    }

    async drawNumbers() {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        return await this.program.methods
            .drawNumbers()
            .accounts({
                lottery: lotteryPda,
                authority: this.wallet.publicKey,
            })
            .rpc();
    }

    async fulfillDraw(randomness: number[]) {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        return await this.program.methods
            .fulfillDraw(randomness)
            .accounts({
                lottery: lotteryPda,
            })
            .rpc();
    }

    async checkTicket(playerPubkey: PublicKey) {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        const [ticketPda] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("ticket"),
                lotteryPda.toBuffer(),
                playerPubkey.toBuffer()
            ],
            this.program.programId
        );

        return await this.program.methods
            .checkTicket()
            .accounts({
                lottery: lotteryPda,
                ticket: ticketPda,
            })
            .rpc();
    }

    async claimPrize(playerPubkey: PublicKey) {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        const [ticketPda] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("ticket"),
                lotteryPda.toBuffer(),
                playerPubkey.toBuffer()
            ],
            this.program.programId
        );

        // Get winner's token account
        const winnerTokenAccount = await getAssociatedTokenAddress(
            this.tokenMint,
            playerPubkey
        );

        // Get escrow token account
        const escrowTokenAccount = await getAssociatedTokenAddress(
            this.tokenMint,
            lotteryPda
        );

        // Get lottery authority PDA
        const [lotteryAuthorityPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        return await this.program.methods
            .claimPrize()
            .accounts({
                lottery: lotteryPda,
                ticket: ticketPda,
                winner: playerPubkey,
                winnerTokenAccount: winnerTokenAccount,
                escrowTokenAccount: escrowTokenAccount,
                lotteryAuthority: lotteryAuthorityPda,
                tokenProgram: TOKEN_PROGRAM_ID,
                systemProgram: SystemProgram.programId,
            })
            .rpc();
    }

    async getLotteryInfo() {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        return await this.program.account.lottery.fetch(lotteryPda);
    }

    async getTicketInfo(playerPubkey: PublicKey) {
        const [lotteryPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("lottery"), this.wallet.publicKey.toBuffer()],
            this.program.programId
        );

        const [ticketPda] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("ticket"),
                lotteryPda.toBuffer(),
                playerPubkey.toBuffer()
            ],
            this.program.programId
        );

        try {
            return await this.program.account.ticket.fetch(ticketPda);
        } catch (error) {
            return null; // Ticket doesn't exist
        }
    }

    // Utility methods
    generateRandomNumbers(count: number, max: number): number[] {
        const numbers: number[] = [];
        while (numbers.length < count) {
            const num = Math.floor(Math.random() * max) + 1;
            if (!numbers.includes(num)) {
                numbers.push(num);
            }
        }
        return numbers.sort((a, b) => a - b);
    }

    validateNumbers(numbers: number[], count: number, max: number): boolean {
        if (numbers.length !== count) return false;
        if (numbers.some(n => n < 1 || n > max)) return false;
        const unique = new Set(numbers);
        return unique.size === numbers.length;
    }

    calculatePrize(matchCount: number, jackpotAmount: number): number {
        switch (matchCount) {
            case 6: return jackpotAmount * 0.8; // 80% of jackpot
            case 5: return jackpotAmount * 0.1; // 10% of jackpot
            case 4: return jackpotAmount * 0.05; // 5% of jackpot
            case 3: return jackpotAmount * 0.02; // 2% of jackpot
            default: return 0;
        }
    }
}

// Usage example
export async function example() {
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");
    const wallet = Keypair.generate(); // In real app, load from file/phantom
    
    // Your actual token mint address
    const tokenMint = new PublicKey("22tekTgH5gP8Cvd5LcwKfj1ohmsgPBqFHrFrmCQtpump");
    
    const client = new LotteryClient(
        new PublicKey("GlocksLotto1111111111111111111111111111111111"),
        connection,
        wallet,
        tokenMint
    );

    try {
        // Create lottery: 0.1 SOL tickets, 6 numbers from 1-49
        console.log("Creating lottery...");
        await client.createLottery(0.1, 6, 49, 10000);

        // Generate random numbers for ticket
        const playerNumbers = client.generateRandomNumbers(6, 49);
        console.log("Buying ticket with numbers:", playerNumbers);
        await client.buyTicket(playerNumbers);

        // Draw numbers (after lottery ends)
        console.log("Drawing numbers...");
        await client.drawNumbers();

        // Check if ticket won
        console.log("Checking ticket...");
        await client.checkTicket(wallet.publicKey);

        // Get lottery info
        const lotteryInfo = await client.getLotteryInfo();
        console.log("Winning numbers:", lotteryInfo.winningNumbers);
        console.log("Total tickets:", lotteryInfo.totalTickets);
        console.log("Jackpot:", lotteryInfo.jackpotAmount / 1e9, "SOL");

        // Get ticket info
        const ticketInfo = await client.getTicketInfo(wallet.publicKey);
        if (ticketInfo) {
            console.log("Your numbers:", ticketInfo.numbers);
            console.log("Matches:", ticketInfo.matchCount);
            console.log("Is winner:", ticketInfo.isWinner);
            
            if (ticketInfo.isWinner && !ticketInfo.prizeClaimed) {
                const prize = client.calculatePrize(ticketInfo.matchCount, lotteryInfo.jackpotAmount);
                console.log("Prize amount:", prize / 1e9, "SOL");
                await client.claimPrize(wallet.publicKey);
                console.log("Prize claimed!");
            }
        }

    } catch (error) {
        console.error("Error:", error);
    }
}

