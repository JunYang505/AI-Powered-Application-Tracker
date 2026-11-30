const {rateLimit} = require ("express-rate-limit");

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const loginLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login" },
    skipSuccessfulRequests: true,
});

// Register
const registerLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many register" },
});


// AI: per user
const aiUserLimiter = rateLimit({
    windowMs: 30 * MINUTE,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "AI limit reached, please try again later" },
    keyGenerator: (req) => String(req.session.userId),
});

// AI: all users, per 24 hours
const aiGlobalLimiter = rateLimit({
    windowMs: 24 * HOUR,
    limit: 100,                
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "No AI uses left today, please try again later" },
    keyGenerator: () => "all-users",
});

module.exports = {
    loginLimiter,
    registerLimiter,
    aiUserLimiter,
    aiGlobalLimiter,
};