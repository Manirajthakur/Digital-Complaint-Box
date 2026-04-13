const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const path = require('path');
const db = require('./database/db');
const notificationService = require('./services/notificationService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session
app.use(session({
    store: new SQLiteStore({ db: 'sessions.sqlite', dir: './database' }),
    secret: 'pccoe_secret_key_change_in_prod',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 } // 1 week
}));

// Global Variables for Views
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    if (req.session.user) {
        const notificationService = require('./services/notificationService');
        notificationService.getUnreadCount(req.session.user.id, (err, count) => {
            res.locals.unreadCount = count || 0;
            next();
        });
    } else {
        res.locals.unreadCount = 0;
        next();
    }
});

// Routes
app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/complaints', require('./routes/complaints'));
app.use('/admin', require('./routes/admin'));
app.use('/interactions', require('./routes/interactions'));
app.use('/suggestions', require('./routes/suggestions'));

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
