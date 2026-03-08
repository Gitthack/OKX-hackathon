/**
 * OKX DeFi Command Center - Main Entry Point
 * Telegram Bot with OpenClaw OKX Skills Integration
 */

require('dotenv').config();
const { createBot } = require('./telegram-bot');
const { createLogger } = require('./utils/logger');

const logger = createLogger('index');

async function main() {
  try {
    logger.info('🚀 Starting OKX DeFi Command Center...');
    
    // Validate environment variables
    validateConfig();
    
    // Initialize and start Telegram bot
    const bot = await createBot();
    
    logger.info('✅ OKX DeFi Command Center is running!');
    logger.info('Press Ctrl+C to stop');
    
    // Graceful shutdown
    process.once('SIGINT', () => {
      logger.info('🛑 Received SIGINT, stopping bot...');
      bot.stop('SIGINT');
      process.exit(0);
    });
    
    process.once('SIGTERM', () => {
      logger.info('🛑 Received SIGTERM, stopping bot...');
      bot.stop('SIGTERM');
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('❌ Failed to start:', error.message);
    process.exit(1);
  }
}

function validateConfig() {
  const required = [
    'TELEGRAM_BOT_TOKEN',
    'OKX_API_KEY',
    'OKX_API_SECRET',
    'OKX_PROJECT_ID'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  
  logger.info('✅ Configuration validated');
}

// Run main
if (require.main === module) {
  main();
}

module.exports = { main };