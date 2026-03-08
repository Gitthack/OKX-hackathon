# OKX DeFi Command Center

Telegram Bot for OKX DeFi operations, integrated with OpenClaw OKX Skills.

## Features

- 💼 Wallet Portfolio Query
- 📊 Token Price & K-Line Charts
- 🔍 Token Search
- 💱 Swap Quotes
- 🚀 On-chain Transaction Broadcasting

## Quick Start

### 1. Install Dependencies

```bash
cd ~/.openclaw/workspace/projects/okx-command-center
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Run the Bot

```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Welcome message |
| `/help` | Show all commands |
| `/portfolio` | Query wallet portfolio |
| `/price <symbol>` | Get token price |
| `/search <keyword>` | Search tokens |
| `/quote <from> <to> <amount>` | Get swap quote |
| `/kline <symbol> <interval>` | Get K-line chart |

## Natural Language Examples

- "查我的资产" - Query portfolio
- "比特币价格" - Get BTC price
- "搜索 ETH" - Search ETH token
- "1 ETH 换 USDC 报价" - Get swap quote

## Project Structure

```
okx-command-center/
├── src/
│   ├── index.js           # Entry point
│   ├── telegram-bot.js    # Telegram bot handler
│   ├── okx-client.js      # OKX Skills client
│   ├── nlu.js             # Natural language understanding
│   └── utils/
│       ├── formatter.js   # Message formatters
│       └── logger.js      # Winston logger
├── skills/                # OpenClaw skill wrappers
│   ├── okx-wallet-portfolio.js
│   ├── okx-dex-market.js
│   ├── okx-dex-token.js
│   ├── okx-dex-swap.js
│   └── okx-onchain-gateway.js
├── config/
│   └── constants.js       # Configuration constants
├── .env.example           # Environment template
└── package.json
```

## License

MIT