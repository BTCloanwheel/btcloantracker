// Database Module - SQLite for persistent storage
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/btcloantracker.db');

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Initialize tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        email TEXT PRIMARY KEY,
        password TEXT,
        tier TEXT DEFAULT 'free',
        stripe_customer_id TEXT,
        subscription_id TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
        email TEXT PRIMARY KEY,
        subscription_id TEXT,
        plan TEXT,
        status TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (email) REFERENCES users(email)
    );
`);

// User operations
const userOps = {
    get: (email) => {
        const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
        const row = stmt.get(email);
        if (row) {
            return {
                email: row.email,
                password: row.password,
                tier: row.tier,
                stripeCustomerId: row.stripe_customer_id,
                subscriptionId: row.subscription_id,
                createdAt: row.created_at
            };
        }
        return null;
    },

    set: (email, user) => {
        const stmt = db.prepare(`
            INSERT INTO users (email, password, tier, stripe_customer_id, subscription_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
                password = COALESCE(excluded.password, password),
                tier = excluded.tier,
                stripe_customer_id = excluded.stripe_customer_id,
                subscription_id = excluded.subscription_id
        `);
        stmt.run(
            email,
            user.password || null,
            user.tier || 'free',
            user.stripeCustomerId || null,
            user.subscriptionId || null,
            user.createdAt || new Date().toISOString()
        );
    },

    has: (email) => {
        const stmt = db.prepare('SELECT 1 FROM users WHERE email = ?');
        return stmt.get(email) !== undefined;
    },

    updateTier: (email, tier) => {
        const stmt = db.prepare('UPDATE users SET tier = ? WHERE email = ?');
        stmt.run(tier, email);
    },

    updateSubscription: (email, subscriptionId, tier) => {
        const stmt = db.prepare('UPDATE users SET subscription_id = ?, tier = ? WHERE email = ?');
        stmt.run(subscriptionId, tier, email);
    },

    clearSubscription: (email) => {
        const stmt = db.prepare('UPDATE users SET subscription_id = NULL, tier = ? WHERE email = ?');
        stmt.run('free', email);
    },

    all: () => {
        const stmt = db.prepare('SELECT * FROM users');
        return stmt.all().map(row => [row.email, {
            email: row.email,
            password: row.password,
            tier: row.tier,
            stripeCustomerId: row.stripe_customer_id,
            subscriptionId: row.subscription_id,
            createdAt: row.created_at
        }]);
    }
};

// Subscription operations
const subscriptionOps = {
    get: (email) => {
        const stmt = db.prepare('SELECT * FROM subscriptions WHERE email = ?');
        const row = stmt.get(email);
        if (row) {
            return {
                id: row.subscription_id,
                plan: row.plan,
                status: row.status
            };
        }
        return null;
    },

    set: (email, subscription) => {
        const stmt = db.prepare(`
            INSERT INTO subscriptions (email, subscription_id, plan, status)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
                subscription_id = excluded.subscription_id,
                plan = excluded.plan,
                status = excluded.status
        `);
        stmt.run(email, subscription.id, subscription.plan, subscription.status);
    },

    delete: (email) => {
        const stmt = db.prepare('DELETE FROM subscriptions WHERE email = ?');
        stmt.run(email);
    }
};

module.exports = { db, users: userOps, subscriptions: subscriptionOps };
