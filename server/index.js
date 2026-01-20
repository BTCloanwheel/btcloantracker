// BTCLoanTracker - Backend Server
// ================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Stripe = require('stripe');
const path = require('path');
const { users, subscriptions } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Stripe (will be configured when you add your key)
const stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'yieldpilot-dev-secret-change-in-production';

// Stripe Price IDs (set these after creating products in Stripe)
const STRIPE_PRICES = {
    standard: process.env.STRIPE_PRICE_STANDARD || 'price_standard_placeholder',
    pro: process.env.STRIPE_PRICE_PRO || 'price_pro_placeholder'
};

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

// Sign up
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        if (users.has(email)) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = {
            email,
            password: hashedPassword,
            tier: 'free',
            createdAt: new Date().toISOString()
        };

        // Create Stripe customer if Stripe is configured
        if (stripe) {
            const customer = await stripe.customers.create({ email });
            user.stripeCustomerId = customer.id;
        }

        users.set(email, user);

        const token = jwt.sign({ email, tier: user.tier }, JWT_SECRET, { expiresIn: '30d' });

        res.json({
            email: user.email,
            tier: user.tier,
            token
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        const user = users.get(email);

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ email, tier: user.tier }, JWT_SECRET, { expiresIn: '30d' });

        res.json({
            email: user.email,
            tier: user.tier,
            token
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Verify token
app.get('/api/auth/verify', (req, res) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = users.get(decoded.email);

        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        res.json({
            email: user.email,
            tier: user.tier
        });
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// ==========================================
// STRIPE PAYMENT ENDPOINTS
// ==========================================

// Create checkout session
app.post('/api/create-checkout-session', async (req, res) => {
    try {
        const { plan, email } = req.body;

        if (!stripe) {
            return res.status(500).json({
                error: 'Stripe not configured. Add STRIPE_SECRET_KEY to .env file.'
            });
        }

        if (!['standard', 'pro'].includes(plan)) {
            return res.status(400).json({ error: 'Invalid plan' });
        }

        if (!email) {
            return res.status(400).json({ error: 'Email required' });
        }

        // Get existing user or create a new Stripe customer
        let user = users.get(email);
        let customerId;

        if (user && user.stripeCustomerId) {
            customerId = user.stripeCustomerId;
        } else {
            // Create Stripe customer for new or unregistered users
            const customer = await stripe.customers.create({ email });
            customerId = customer.id;

            // If user exists but has no Stripe ID, update them
            if (user) {
                user.stripeCustomerId = customerId;
            } else {
                // Create a minimal user record for tracking
                users.set(email, {
                    email,
                    tier: 'free',
                    stripeCustomerId: customerId,
                    createdAt: new Date().toISOString()
                });
            }
        }

        // Create checkout session
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [{
                price: STRIPE_PRICES[plan],
                quantity: 1,
            }],
            mode: 'subscription',
            success_url: `${req.headers.origin || 'http://localhost:3000'}/?session_id={CHECKOUT_SESSION_ID}&success=true`,
            cancel_url: `${req.headers.origin || 'http://localhost:3000'}/?canceled=true`,
            metadata: {
                email,
                plan
            }
        });

        res.json({ url: session.url });

    } catch (error) {
        console.error('Stripe error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Stripe webhook
app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe) {
        return res.status(500).json({ error: 'Stripe not configured' });
    }

    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object;
            const { email, plan } = session.metadata;

            const user = users.get(email);
            if (user) {
                users.updateSubscription(email, session.subscription, plan);
                subscriptions.set(email, {
                    id: session.subscription,
                    plan,
                    status: 'active'
                });
                console.log(`✅ User ${email} upgraded to ${plan}`);
            }
            break;
        }

        case 'customer.subscription.updated': {
            const subscription = event.data.object;
            // Handle subscription updates (downgrades, etc.)
            break;
        }

        case 'customer.subscription.deleted': {
            const subscription = event.data.object;
            // Find user by subscription ID and downgrade to free
            for (const [email, user] of users.all()) {
                if (user.subscriptionId === subscription.id) {
                    users.clearSubscription(email);
                    subscriptions.delete(email);
                    console.log(`⚠️ User ${email} subscription canceled`);
                    break;
                }
            }
            break;
        }

        case 'invoice.payment_failed': {
            const invoice = event.data.object;
            // Handle failed payment - could send email notification
            console.log('Payment failed for invoice:', invoice.id);
            break;
        }

        default:
            console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
});

// Get subscription status
app.get('/api/subscription/:email', (req, res) => {
    const { email } = req.params;
    const user = users.get(email);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    const subscription = subscriptions.get(email);

    res.json({
        tier: user.tier,
        subscription: subscription || null
    });
});

// Cancel subscription
app.post('/api/cancel-subscription', async (req, res) => {
    try {
        const { email } = req.body;

        if (!stripe) {
            return res.status(500).json({ error: 'Stripe not configured' });
        }

        const user = users.get(email);

        if (!user || !user.subscriptionId) {
            return res.status(400).json({ error: 'No active subscription' });
        }

        await stripe.subscriptions.cancel(user.subscriptionId);

        users.clearSubscription(email);
        subscriptions.delete(email);

        res.json({ success: true, message: 'Subscription canceled' });

    } catch (error) {
        console.error('Cancel subscription error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// CUSTOMER PORTAL (for managing subscription)
// ==========================================

app.post('/api/create-portal-session', async (req, res) => {
    try {
        const { email } = req.body;

        if (!stripe) {
            return res.status(500).json({ error: 'Stripe not configured' });
        }

        const user = users.get(email);

        if (!user || !user.stripeCustomerId) {
            return res.status(400).json({ error: 'No Stripe customer found' });
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: user.stripeCustomerId,
            return_url: req.headers.origin || 'http://localhost:3000'
        });

        res.json({ url: session.url });

    } catch (error) {
        console.error('Portal session error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// STOCK PRICE PROXY (to avoid CORS issues)
// ==========================================

app.get('/api/stock/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const apiKey = process.env.FINNHUB_API_KEY || req.query.apiKey;

        if (!apiKey) {
            return res.status(400).json({ error: 'API key required' });
        }

        const response = await fetch(
            `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`
        );
        const data = await response.json();

        res.json(data);

    } catch (error) {
        console.error('Stock price error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        stripe: stripe ? 'configured' : 'not configured',
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// CATCH-ALL FOR SPA
// ==========================================

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════╗
║         🚀 BTCLoanTracker Server              ║
╠═══════════════════════════════════════════════╣
║  Local:   http://localhost:${PORT}               ║
║  Stripe:  ${stripe ? '✅ Configured' : '❌ Not configured (add .env)'}          ║
╚═══════════════════════════════════════════════╝
    `);

    if (!stripe) {
        console.log(`
📝 To enable Stripe payments:
   1. Create a Stripe account at https://stripe.com
   2. Create a .env file with:
      STRIPE_SECRET_KEY=sk_test_xxx
      STRIPE_WEBHOOK_SECRET=whsec_xxx
      STRIPE_PRICE_STANDARD=price_xxx
      STRIPE_PRICE_PRO=price_xxx
   3. Create products in Stripe Dashboard:
      - YieldPilot Standard: $9/month
      - YieldPilot Pro: $19/month
        `);
    }
});

module.exports = app;
