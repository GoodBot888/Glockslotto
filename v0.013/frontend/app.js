// GlocksLotto Frontend Application
class GlocksLottoApp {
    constructor() {
        this.connection = null;
        this.wallet = null;
        this.selectedNumbers = [];
        this.lotteryInfo = null;
        this.ticketInfo = null;
        this.isConnected = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.generateNumberGrid();
        this.updateUI();
    }

    setupEventListeners() {
        // Wallet connection
        document.getElementById('connectWallet').addEventListener('click', () => this.connectWallet());
        
        // Number selection
        document.getElementById('randomNumbers').addEventListener('click', () => this.generateRandomNumbers());
        document.getElementById('buyTicket').addEventListener('click', () => this.buyTicket());
        
        // Lottery actions
        document.getElementById('checkTicket').addEventListener('click', () => this.checkTicket());
        document.getElementById('claimPrize').addEventListener('click', () => this.claimPrize());
        
        // Admin controls
        document.getElementById('createLottery').addEventListener('click', () => this.createLottery());
        document.getElementById('drawNumbers').addEventListener('click', () => this.drawNumbers());
    }

    generateNumberGrid() {
        const grid = document.getElementById('numberGrid');
        grid.innerHTML = '';
        
        for (let i = 1; i <= 49; i++) {
            const btn = document.createElement('button');
            btn.className = 'number-btn';
            btn.textContent = i;
            btn.addEventListener('click', () => this.toggleNumber(i));
            grid.appendChild(btn);
        }
    }

    toggleNumber(number) {
        const index = this.selectedNumbers.indexOf(number);
        if (index > -1) {
            this.selectedNumbers.splice(index, 1);
        } else if (this.selectedNumbers.length < 6) {
            this.selectedNumbers.push(number);
        }
        
        this.updateSelectedNumbers();
        this.updateBuyButton();
    }

    updateSelectedNumbers() {
        const display = document.getElementById('selectedNumbersDisplay');
        display.innerHTML = '';
        
        this.selectedNumbers.sort((a, b) => a - b).forEach(num => {
            const span = document.createElement('span');
            span.className = 'selected-number';
            span.textContent = num;
            display.appendChild(span);
        });
    }

    updateBuyButton() {
        const btn = document.getElementById('buyTicket');
        btn.disabled = this.selectedNumbers.length !== 6 || !this.isConnected;
    }

    generateRandomNumbers() {
        this.selectedNumbers = [];
        const numbers = [];
        
        while (numbers.length < 6) {
            const num = Math.floor(Math.random() * 49) + 1;
            if (!numbers.includes(num)) {
                numbers.push(num);
            }
        }
        
        this.selectedNumbers = numbers.sort((a, b) => a - b);
        this.updateSelectedNumbers();
        this.updateBuyButton();
        this.updateNumberButtons();
    }

    updateNumberButtons() {
        document.querySelectorAll('.number-btn').forEach(btn => {
            btn.classList.remove('selected');
            if (this.selectedNumbers.includes(parseInt(btn.textContent))) {
                btn.classList.add('selected');
            }
        });
    }

    async connectWallet() {
        try {
            this.showStatus('Connecting to wallet...', 'info');
            
            // For demo purposes, we'll create a random keypair
            // In production, you'd connect to Phantom or other wallet
            this.wallet = solanaWeb3.Keypair.generate();
            this.connection = new solanaWeb3.Connection('https://api.devnet.solana.com', 'confirmed');
            this.isConnected = true;
            
            document.getElementById('walletAddress').textContent = this.wallet.publicKey.toString();
            document.getElementById('walletAddress').classList.remove('hidden');
            document.getElementById('connectWallet').textContent = 'Connected';
            document.getElementById('connectWallet').disabled = true;
            
            this.updateBuyButton();
            this.showStatus('Wallet connected successfully!', 'success');
            
            // Load lottery info
            await this.loadLotteryInfo();
            
        } catch (error) {
            console.error('Wallet connection error:', error);
            this.showStatus('Failed to connect wallet', 'error');
        }
    }

    async loadLotteryInfo() {
        try {
            // Mock lottery info for demo
            this.lotteryInfo = {
                ticketPrice: 1, // 1 token
                numbersPerTicket: 6,
                numberRange: 49,
                totalTickets: 0,
                jackpotAmount: 0,
                isDrawn: false,
                winningNumbers: []
            };
            
            this.updateLotteryInfo();
            
        } catch (error) {
            console.error('Error loading lottery info:', error);
        }
    }

    updateLotteryInfo() {
        if (!this.lotteryInfo) return;
        
        document.getElementById('ticketPrice').textContent = `${this.lotteryInfo.ticketPrice} Token`;
        document.getElementById('numbersToPick').textContent = this.lotteryInfo.numbersPerTicket;
        document.getElementById('numberRange').textContent = `1-${this.lotteryInfo.numberRange}`;
        document.getElementById('totalTickets').textContent = this.lotteryInfo.totalTickets;
        document.getElementById('jackpotAmount').textContent = `${this.lotteryInfo.jackpotAmount} Tokens`;
        document.getElementById('lotteryStatus').textContent = this.lotteryInfo.isDrawn ? 'Drawn' : 'Active';
    }

    async buyTicket() {
        if (!this.isConnected || this.selectedNumbers.length !== 6) {
            this.showStatus('Please connect wallet and select 6 numbers', 'error');
            return;
        }

        try {
            this.showStatus('Buying ticket...', 'info');
            
            // Mock ticket purchase
            const ticketId = Date.now();
            this.ticketInfo = {
                lottery: 'mock-lottery-id',
                player: this.wallet.publicKey.toString(),
                numbers: [...this.selectedNumbers],
                ticketId: ticketId,
                matchCount: 0,
                isWinner: false,
                prizeClaimed: false
            };
            
            // Update lottery info
            this.lotteryInfo.totalTickets++;
            this.lotteryInfo.jackpotAmount += this.lotteryInfo.ticketPrice;
            this.updateLotteryInfo();
            
            this.showStatus(`Ticket purchased successfully! Ticket ID: ${ticketId}`, 'success');
            
            // Show admin controls for demo
            document.getElementById('adminControls').classList.remove('hidden');
            
        } catch (error) {
            console.error('Error buying ticket:', error);
            this.showStatus('Failed to buy ticket', 'error');
        }
    }

    async createLottery() {
        try {
            this.showStatus('Creating new lottery...', 'info');
            
            // Mock lottery creation
            this.lotteryInfo = {
                ticketPrice: 1, // 1 token
                numbersPerTicket: 6,
                numberRange: 49,
                totalTickets: 0,
                jackpotAmount: 0,
                isDrawn: false,
                winningNumbers: []
            };
            
            this.updateLotteryInfo();
            this.showStatus('New lottery created!', 'success');
            
        } catch (error) {
            console.error('Error creating lottery:', error);
            this.showStatus('Failed to create lottery', 'error');
        }
    }

    async drawNumbers() {
        try {
            this.showStatus('Drawing numbers...', 'info');
            
            // Generate random winning numbers
            const winningNumbers = [];
            while (winningNumbers.length < 6) {
                const num = Math.floor(Math.random() * 49) + 1;
                if (!winningNumbers.includes(num)) {
                    winningNumbers.push(num);
                }
            }
            
            this.lotteryInfo.winningNumbers = winningNumbers.sort((a, b) => a - b);
            this.lotteryInfo.isDrawn = true;
            
            this.updateLotteryInfo();
            this.displayWinningNumbers();
            this.showStatus('Numbers drawn successfully!', 'success');
            
        } catch (error) {
            console.error('Error drawing numbers:', error);
            this.showStatus('Failed to draw numbers', 'error');
        }
    }

    displayWinningNumbers() {
        const card = document.getElementById('winningNumbersCard');
        const display = document.getElementById('winningNumbersDisplay');
        
        display.innerHTML = '';
        this.lotteryInfo.winningNumbers.forEach(num => {
            const span = document.createElement('span');
            span.className = 'winning-number';
            span.textContent = num;
            display.appendChild(span);
        });
        
        card.classList.remove('hidden');
    }

    async checkTicket() {
        if (!this.ticketInfo) {
            this.showStatus('No ticket to check', 'error');
            return;
        }

        try {
            this.showStatus('Checking ticket...', 'info');
            
            // Count matches
            let matchCount = 0;
            this.ticketInfo.numbers.forEach(num => {
                if (this.lotteryInfo.winningNumbers.includes(num)) {
                    matchCount++;
                }
            });
            
            this.ticketInfo.matchCount = matchCount;
            this.ticketInfo.isWinner = matchCount >= 3;
            
            this.displayResults();
            
        } catch (error) {
            console.error('Error checking ticket:', error);
            this.showStatus('Failed to check ticket', 'error');
        }
    }

    displayResults() {
        const card = document.getElementById('resultsCard');
        const display = document.getElementById('resultsDisplay');
        const claimBtn = document.getElementById('claimPrize');
        
        let html = `
            <h3>Your Numbers: ${this.ticketInfo.numbers.join(', ')}</h3>
            <h3>Winning Numbers: ${this.lotteryInfo.winningNumbers.join(', ')}</h3>
            <h3>Matches: ${this.ticketInfo.matchCount}/6</h3>
        `;
        
        if (this.ticketInfo.isWinner) {
            const prizeAmount = this.calculatePrize(this.ticketInfo.matchCount);
            html += `
                <div class="status success">
                    <h2>🎉 Congratulations! You Won!</h2>
                    <p>Prize Amount: ${prizeAmount} Tokens</p>
                </div>
            `;
            
            if (!this.ticketInfo.prizeClaimed) {
                claimBtn.classList.remove('hidden');
            } else {
                html += '<p>Prize already claimed!</p>';
            }
        } else {
            html += `
                <div class="status error">
                    <h2>Better luck next time!</h2>
                    <p>You need at least 3 matches to win.</p>
                </div>
            `;
        }
        
        display.innerHTML = html;
        card.classList.remove('hidden');
    }

    calculatePrize(matchCount) {
        const jackpot = this.lotteryInfo.jackpotAmount;
        switch (matchCount) {
            case 6: return (jackpot * 0.8).toFixed(3);
            case 5: return (jackpot * 0.1).toFixed(3);
            case 4: return (jackpot * 0.05).toFixed(3);
            case 3: return (jackpot * 0.02).toFixed(3);
            default: return 0;
        }
    }

    async claimPrize() {
        try {
            this.showStatus('Claiming prize...', 'info');
            
            // Mock prize claim
            this.ticketInfo.prizeClaimed = true;
            document.getElementById('claimPrize').classList.add('hidden');
            
            this.showStatus('Prize claimed successfully!', 'success');
            
        } catch (error) {
            console.error('Error claiming prize:', error);
            this.showStatus('Failed to claim prize', 'error');
        }
    }

    showStatus(message, type) {
        const statusEl = document.getElementById('statusMessage');
        statusEl.textContent = message;
        statusEl.className = `status ${type}`;
        statusEl.classList.remove('hidden');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            statusEl.classList.add('hidden');
        }, 5000);
    }

    updateUI() {
        // Update any UI elements that need refreshing
        this.updateBuyButton();
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new GlocksLottoApp();
});

