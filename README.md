# YieldPilot 📊

**Bitcoin Loan / Dividend Wheel Tracker**

A SaaS web application for tracking high-yield dividend investments against BTC-backed loans. Monitor your portfolio, track dividends, analyze performance, and manage your wheel strategy.

## Features

### Free Tier
- Manual data entry
- Basic dashboard
- BTC price tracking (live from CoinGecko)
- 5 tickers auto-refresh
- CSV import/export
- Local data storage

### Standard ($9/mo)
- Unlimited tickers
- Full dashboard with all metrics
- Auto stock price refresh (Finnhub API)
- Google Sheets import
- Income reports (weekly/monthly)
- Tax-friendly CSV export
- Wheel Score & Safety Score

### Pro ($19/mo)
- Everything in Standard
- Broker imports (Robinhood, Fidelity, Schwab)
- PDF dashboard snapshots
- Loan payoff projections
- Advanced analytics
- API access
- Priority support

## Quick Start

### Option 1: Static File (No Backend)
Just open `public/index.html` in your browser. All features work locally with data stored in browser localStorage.

### Option 2: Full Stack with Payments

1. **Install dependencies:**
   ```bash
   cd bitcoin-wheel-tracker
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your keys
   ```

3. **Start the server:**
   ```bash
   npm start
   # or for development:
   npm run dev
   ```

4. **Open in browser:**
   ```
   http://localhost:3000
   ```

## Stripe Setup (for Payments)

1. Create a [Stripe account](https://stripe.com)

2. In Stripe Dashboard, create two products:
   - **YieldPilot Standard**: $9/month recurring
   - **YieldPilot Pro**: $19/month recurring

3. Copy the Price IDs to your `.env` file

4. Set up webhook endpoint:
   - URL: `https://yourdomain.com/api/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`

5. Copy the webhook signing secret to `.env`

## Stock Price API Setup

1. Get a free API key from [Finnhub](https://finnhub.io/register)
2. Enter it in Settings → Stock Price API in the app
3. Or add to `.env` as `FINNHUB_API_KEY`

## Project Structure

```
yieldpilot/
├── public/
│   ├── index.html      # Main app (standalone works without backend)
│   ├── js/
│   │   └── app.js      # All frontend logic
│   ├── icons/          # PWA icons (add your own)
│   ├── manifest.json   # PWA manifest
│   └── sw.js           # Service worker for offline support
├── server/
│   └── index.js        # Express backend with Stripe
├── package.json
├── .env.example
└── README.md
```

## PWA / iOS Installation

The app is PWA-ready. On iOS:
1. Open the app in Safari
2. Tap Share → Add to Home Screen
3. The app will work like a native app

## Deployment

### Vercel (Recommended)
```bash
npm i -g vercel
vercel
```

### Railway
```bash
railway login
railway init
railway up
```

### Heroku
```bash
heroku create yieldpilot
git push heroku main
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## Data Import Formats

### Dividend CSV
```csv
date,ticker,amount,notes
2025-01-15,MSTY,110.00,Weekly payout
2025-01-08,PLTY,63.00,Weekly payout
```

### Position CSV
```csv
ticker,shares,price,cost_basis
MSTY,200,28.90,5500
HOOY,100,18.50,1750
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/signup` | POST | Create account |
| `/api/auth/login` | POST | Login |
| `/api/auth/verify` | GET | Verify token |
| `/api/create-checkout-session` | POST | Start Stripe checkout |
| `/api/webhook` | POST | Stripe webhook |
| `/api/subscription/:email` | GET | Get subscription status |
| `/api/cancel-subscription` | POST | Cancel subscription |
| `/api/create-portal-session` | POST | Stripe customer portal |
| `/api/stock/:symbol` | GET | Get stock price |
| `/api/health` | GET | Server health check |

## Roadmap

- [ ] Custom price alerts
- [ ] Email notifications
- [ ] Mobile app (React Native)
- [ ] Multi-portfolio support
- [ ] Social sharing
- [ ] Dividend calendar
- [ ] Tax lot tracking
- [ ] Integration with more brokers

## Support

- Report issues: Create a GitHub issue
- Feature requests: Open a discussion
- Contact: support@yieldpilot.app (once deployed)

## License

MIT License - feel free to use and modify.

---

Built with ❤️ for dividend investors and wheel traders.
