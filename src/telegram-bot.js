/**
 * Telegram Bot Handler
 * Processes user commands and natural language queries
 */

const { Telegraf } = require('telegraf');
const { message } = require('telegraf/filters');
const { NLU } = require('./nlu');
const { OKXClient } = require('./okx-client');
const { createLogger } = require('./utils/logger');
const { formatPortfolio, formatPrice, formatQuote, formatSearchResults, formatKline } = require('./utils/formatter');

const logger = createLogger('telegram-bot');

class TelegramBot {
  constructor() {
    this.bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
    this.nlu = new NLU();
    this.okx = new OKXClient();
    this.userSessions = new Map();
    this.setupHandlers();
  }

  setupHandlers() {
    // Start command
    this.bot.command('start', this.handleStart.bind(this));
    
    // Help command
    this.bot.command('help', this.handleHelp.bind(this));
    
    // Portfolio command
    this.bot.command('portfolio', this.handlePortfolio.bind(this));
    
    // Price command
    this.bot.command('price', this.handlePrice.bind(this));
    
    // Search command
    this.bot.command('search', this.handleSearch.bind(this));
    
    // Quote command
    this.bot.command('quote', this.handleQuote.bind(this));
    
    // K-line command
    this.bot.command('kline', this.handleKline.bind(this));
    
    // Natural language handler
    this.bot.on(message('text'), this.handleNaturalLanguage.bind(this));
    
    // Error handler
    this.bot.catch(this.handleError.bind(this));
  }

  async handleStart(ctx) {
    const welcomeMsg = `
🎉 *Welcome to OKX DeFi Command Center!*

我是您的DeFi助手，可以帮您：
• 💼 查询钱包资产
• 📊 查看代币价格
• 🔍 搜索代币信息
• 💱 获取兑换报价
• 📈 查看K线图表

使用 /help 查看所有命令
或直接发送自然语言，例如：
• "查我的资产"
• "比特币价格"
• "ETH 兑换 USDC 报价"
    `;
    
    await ctx.replyWithMarkdownV2(welcomeMsg);
    logger.info(`User ${ctx.from.id} started the bot`);
  }

  async handleHelp(ctx) {
    const helpMsg = `
📚 *Available Commands*

*/portfolio* \- 查询钱包资产
*/price \<symbol\>* \- 查询代币价格
*/search \<keyword\>* \- 搜索代币
*/quote \<from\> \<to\> \<amount\>* \- 获取兑换报价
*/kline \<symbol\> \<interval\>* \- K线图表

💡 *自然语言示例：*
• "查我的资产"
• "比特币价格"
• "搜索 ETH"
• "1 ETH 换 USDC 报价"
• "ETH 1小时K线"
    `;
    
    await ctx.replyWithMarkdownV2(helpMsg);
  }

  async handlePortfolio(ctx) {
    const userId = ctx.from.id;
    
    try {
      await ctx.replyWithMarkdownV2('⏳ 正在查询资产，请稍候...');
      
      const portfolio = await this.okx.getPortfolio(userId);
      const formatted = formatPortfolio(portfolio);
      
      await ctx.replyWithMarkdownV2(formatted);
      logger.info(`Portfolio queried by user ${userId}`);
      
    } catch (error) {
      logger.error('Portfolio query failed:', error);
      await ctx.replyWithMarkdownV2(`❌ 查询失败: ${this.escapeMarkdown(error.message)}`);
    }
  }

  async handlePrice(ctx) {
    const args = ctx.message.text.split(' ').slice(1);
    
    if (args.length < 1) {
      await ctx.replyWithMarkdownV2('⚠️ 请提供代币符号，例如: `/price BTC`');
      return;
    }
    
    const symbol = args[0].toUpperCase();
    
    try {
      await ctx.replyWithMarkdownV2(`⏳ 正在查询 ${symbol} 价格...`);
      
      const priceData = await this.okx.getPrice(symbol);
      const formatted = formatPrice(priceData);
      
      await ctx.replyWithMarkdownV2(formatted);
      
    } catch (error) {
      logger.error('Price query failed:', error);
      await ctx.replyWithMarkdownV2(`❌ 查询失败: ${this.escapeMarkdown(error.message)}`);
    }
  }

  async handleSearch(ctx) {
    const args = ctx.message.text.split(' ').slice(1);
    
    if (args.length < 1) {
      await ctx.replyWithMarkdownV2('⚠️ 请提供搜索关键词，例如: `/search Ethereum`');
      return;
    }
    
    const keyword = args.join(' ');
    
    try {
      await ctx.replyWithMarkdownV2(`⏳ 正在搜索 "${keyword}"...`);
      
      const results = await this.okx.searchToken(keyword);
      const formatted = formatSearchResults(results);
      
      await ctx.replyWithMarkdownV2(formatted);
      
    } catch (error) {
      logger.error('Search failed:', error);
      await ctx.replyWithMarkdownV2(`❌ 搜索失败: ${this.escapeMarkdown(error.message)}`);
    }
  }

  async handleQuote(ctx) {
    const args = ctx.message.text.split(' ').slice(1);
    
    if (args.length < 3) {
      await ctx.replyWithMarkdownV2('⚠️ 格式: `/quote <from> <to> <amount>`\\n例如: `/quote ETH USDC 1`');
      return;
    }
    
    const [fromToken, toToken, amount] = args;
    
    try {
      await ctx.replyWithMarkdownV2(`⏳ 正在获取 ${amount} ${fromToken} → ${toToken} 的报价...`);
      
      const quote = await this.okx.getSwapQuote(fromToken, toToken, amount);
      const formatted = formatQuote(quote);
      
      // Add confirm button
      const keyboard = {
        inline_keyboard: [[
          { text: '✅ 确认兑换', callback_data: `swap:${fromToken}:${toToken}:${amount}` },
          { text: '❌ 取消', callback_data: 'cancel' }
        ]]
      };
      
      await ctx.replyWithMarkdownV2(formatted, { reply_markup: keyboard });
      
    } catch (error) {
      logger.error('Quote failed:', error);
      await ctx.replyWithMarkdownV2(`❌ 获取报价失败: ${this.escapeMarkdown(error.message)}`);
    }
  }

  async handleKline(ctx) {
    const args = ctx.message.text.split(' ').slice(1);
    
    if (args.length < 1) {
      await ctx.replyWithMarkdownV2('⚠️ 格式: `/kline <symbol> [interval]`\\n例如: `/kline BTC 1H`');
      return;
    }
    
    const symbol = args[0].toUpperCase();
    const interval = args[1] || '1H';
    
    try {
      await ctx.replyWithMarkdownV2(`⏳ 正在获取 ${symbol} ${interval} K线数据...`);
      
      const klineData = await this.okx.getKline(symbol, interval);
      const formatted = formatKline(klineData);
      
      await ctx.replyWithMarkdownV2(formatted);
      
    } catch (error) {
      logger.error('Kline query failed:', error);
      await ctx.replyWithMarkdownV2(`❌ 获取K线失败: ${this.escapeMarkdown(error.message)}`);
    }
  }

  async handleNaturalLanguage(ctx) {
    const text = ctx.message.text;
    const userId = ctx.from.id;
    
    try {
      // Parse intent using NLU
      const intent = this.nlu.parse(text);
      
      logger.info(`NLU parsed intent: ${intent.type}`, { text, intent });
      
      // Route to appropriate handler based on intent
      switch (intent.type) {
        case 'portfolio':
          await this.handlePortfolio(ctx);
          break;
          
        case 'price':
          if (intent.params.symbol) {
            ctx.message.text = `/price ${intent.params.symbol}`;
            await this.handlePrice(ctx);
          } else {
            await ctx.replyWithMarkdownV2('⚠️ 请指定代币符号，例如: "比特币价格"');
          }
          break;
          
        case 'search':
          if (intent.params.keyword) {
            ctx.message.text = `/search ${intent.params.keyword}`;
            await this.handleSearch(ctx);
          }
          break;
          
        case 'quote':
          if (intent.params.from && intent.params.to && intent.params.amount) {
            ctx.message.text = `/quote ${intent.params.from} ${intent.params.to} ${intent.params.amount}`;
            await this.handleQuote(ctx);
          } else {
            await ctx.replyWithMarkdownV2('⚠️ 请提供完整的兑换信息，例如: "1 ETH 换 USDC"');
          }
          break;
          
        case 'kline':
          if (intent.params.symbol) {
            const interval = intent.params.interval || '1H';
            ctx.message.text = `/kline ${intent.params.symbol} ${interval}`;
            await this.handleKline(ctx);
          }
          break;
          
        case 'greeting':
          await ctx.replyWithMarkdownV2('👋 您好！请问有什么可以帮您？使用 /help 查看所有功能。');
          break;
          
        default:
          await ctx.replyWithMarkdownV2('🤔 我不太理解您的意思。使用 /help 查看支持的命令。');
      }
      
    } catch (error) {
      logger.error('NLU handling failed:', error);
      await ctx.replyWithMarkdownV2('❌ 处理请求时出错，请重试或使用命令格式。');
    }
  }

  handleError(err, ctx) {
    logger.error('Bot error:', err);
    if (ctx) {
      ctx.reply('❌ 发生错误，请稍后重试').catch(e => logger.error('Error sending error message:', e));
    }
  }

  escapeMarkdown(text) {
    return text.replace(/[_*\[\]()~`>#+\-=|{}.!]/g, '\\$&');
  }

  async start() {
    // Launch bot
    await this.bot.launch();
    logger.info('Telegram bot started');
  }

  stop(reason) {
    this.bot.stop(reason);
    logger.info('Telegram bot stopped');
  }
}

async function createBot() {
  const bot = new TelegramBot();
  await bot.start();
  return bot;
}

module.exports = { TelegramBot, createBot };