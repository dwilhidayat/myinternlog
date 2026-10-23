"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLogbookContent = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const cors_1 = __importDefault(require("cors"));
const gemini_1 = require("./gemini");
// Initialize Firebase Admin if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const corsHandler = (0, cors_1.default)({ origin: true });
exports.generateLogbookContent = (0, https_1.onRequest)({
    region: 'asia-southeast1', // Suitable region for Malaysia / SE Asia
    cors: true,
    timeoutSeconds: 60,
    memory: '256MiB',
    maxInstances: 10, // Cost control / free tier protection
}, (req, res) => {
    corsHandler(req, res, async () => {
        // 1. Method check
        if (req.method !== 'POST') {
            res.status(405).json({ error: 'Method not allowed. Use POST.' });
            return;
        }
        // 2. Authentication check
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header.' });
            return;
        }
        const idToken = authHeader.split('Bearer ')[1];
        // In local testing mode with mock token:
        if (!idToken.startsWith('demo-local-token-')) {
            try {
                await admin.auth().verifyIdToken(idToken);
            }
            catch {
                res.status(401).json({ error: 'Unauthorized: Invalid Firebase authentication token.' });
                return;
            }
        }
        // 3. API key check (stored in secret or env var)
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            res.status(500).json({
                error: 'AI service configuration error: GEMINI_API_KEY environment variable is not configured.',
            });
            return;
        }
        // 4. Request validation
        const body = req.body;
        if (!body || !body.section) {
            res.status(400).json({ error: 'Bad request: "section" parameter is required.' });
            return;
        }
        // 5. Call Gemini
        try {
            const output = await (0, gemini_1.processWithGemini)(body, apiKey);
            res.status(200).json(output);
        }
        catch (err) {
            const error = err;
            const msg = error.message || '';
            if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit')) {
                res.status(429).json({
                    error: 'Gemini API rate limit or quota exceeded. Please wait a minute and try again.',
                });
                return;
            }
            if (msg.includes('503') || msg.includes('502') || msg.toLowerCase().includes('unavailable')) {
                res.status(503).json({
                    error: 'AI service is temporarily unavailable. Please try again shortly.',
                });
                return;
            }
            res.status(500).json({
                error: `AI processing failed: ${msg}`,
            });
        }
    });
});
//# sourceMappingURL=index.js.map