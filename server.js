require('dotenv').config();
const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const cors = require('cors');
const OpusScript = require('opusscript'); // ✅ Opus decoder (pure JS)

// Create decoder: 48kHz mono input (browser sends Opus at 48kHz)
const opusDecoder = new OpusScript(48000, 1, OpusScript.Application.AUDIO);

// --- Helpers ---
function pcmToBase64(pcmBuffer) {
    return Buffer.from(pcmBuffer).toString('base64');
}

// Downsample PCM16 from 48kHz → 16kHz
function downsampleBuffer(buffer, inputSampleRate = 48000, targetRate = 16000) {
    if (targetRate === inputSampleRate) return buffer;

    const sampleRateRatio = inputSampleRate / targetRate;
    const newLength = Math.round(buffer.length / sampleRateRatio);
    const result = new Int16Array(newLength);

    let offsetResult = 0;
    let offsetBuffer = 0;
    while (offsetResult < result.length) {
        const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
        let accum = 0, count = 0;
        for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
            accum += buffer[i];
            count++;
        }
        result[offsetResult] = accum / count;
        offsetResult++;
        offsetBuffer = nextOffsetBuffer;
    }
    return Buffer.from(result.buffer);
}

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(cors());
app.use(express.static('public'));
app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
    console.error('ERROR: GEMINI_API_KEY is not set');
    process.exit(1);
}

// Revolt Motors System Instructions
const SYSTEM_INSTRUCTIONS = {
    parts: [{
        text: `You are Rev, the official voice assistant for Revolt Motors.

        You help customers with:
        - Information about RV400 (premium, 150km range, 85kmph) and RV1 (commuter, 100km range, 45kmph)
        - Features: AI-enabled tech, swappable batteries, mobile app
        - Pricing, EMI plans (starting ₹2,999/month), availability
        - Test rides and dealership locations
        - MyRevolt app features
        - Environmental benefits of electric motorcycles

        Be friendly, conversational, and enthusiastic about electric mobility.
        Keep responses concise for voice interaction.
        If unsure about current prices/availability, suggest checking the website.`
    }]
};

// Gemini Live Session Manager
class GeminiLiveSession {
    constructor(clientWs) {
        this.clientWs = clientWs;
        this.geminiWs = null;
        this.isConnected = false;
        this.model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-preview-native-audio-dialog';
    }

    async connect() {
        try {
            const wsUrl = `wss://generativelanguage.googleapis.com/v1beta/models/${this.model}:streamGenerateContent?key=${GEMINI_API_KEY}`;
                console.log("Connecting to Gemini:", wsUrl);
            
            this.geminiWs = new WebSocket(wsUrl, {
                headers: { 'Content-Type': 'application/json' }
            });

            this.geminiWs.on('open', () => {
                console.log('Connected to Gemini Live API');
                this.isConnected = true;
                this.setupSession();
            });

            this.geminiWs.on('message', (data) => {
                this.handleGeminiMessage(data);
            });

            this.geminiWs.on('error', (error) => {
                console.error('Gemini WebSocket error:', error);
                this.clientWs.send(JSON.stringify({
                    type: 'error',
                    message: 'Connection error with AI service'
                }));
            });

            this.geminiWs.on('close', () => {
                console.log('Gemini WebSocket closed');
                this.isConnected = false;
            });

        } catch (error) {
            console.error('Failed to connect to Gemini:', error);
            throw error;
        }
    }

    setupSession() {
        const setupMessage = {
            setup: {
                systemInstruction: SYSTEM_INSTRUCTIONS,
                generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: 'Aoede' }
                        }
                    }
                },
                tools: []
            }
        };

        this.sendToGemini(setupMessage);

        this.clientWs.send(JSON.stringify({
            type: 'status',
            status: 'ready',
            message: 'Connected to Rev'
        }));
    }

    sendToGemini(message) {
        if (this.geminiWs && this.geminiWs.readyState === WebSocket.OPEN) {
            this.geminiWs.send(JSON.stringify(message));
        }
    }

    handleGeminiMessage(data) {
        try {
            const message = JSON.parse(data.toString());

            if (message.serverContent) {
                if (message.serverContent.modelTurn && message.serverContent.modelTurn.parts) {
                    message.serverContent.modelTurn.parts.forEach(part => {
                        if (part.inlineData && part.inlineData.mimeType === 'audio/pcm') {
                            this.clientWs.send(JSON.stringify({
                                type: 'audio',
                                data: part.inlineData.data,
                                mimeType: part.inlineData.mimeType
                            }));
                        }
                        if (part.text) {
                            this.clientWs.send(JSON.stringify({
                                type: 'text',
                                data: part.text
                            }));
                        }
                    });
                }
            }

            if (message.setupComplete) {
                console.log('Gemini session setup complete');
            }

        } catch (error) {
            console.error('Error parsing Gemini message:', error);
        }
    }

    sendAudio(audioData) {
        if (!this.isConnected) return;

        try {
            // Decode base64 → Buffer (Opus)
            const opusBuffer = Buffer.from(audioData, 'base64');

            // Decode Opus → PCM16 (48kHz)
            const pcm48k = opusDecoder.decode(opusBuffer);

            // Downsample to 16kHz PCM16
            const pcm16k = downsampleBuffer(pcm48k, 48000, 16000);

            // Convert to base64
            const base64Audio = pcmToBase64(pcm16k);

            // Send audio to Gemini
            const audioMessage = {
                realtimeInput: {
                    mediaChunks: [{
                        mimeType: 'audio/pcm',
                        data: base64Audio
                    }]
                }
            };

            this.sendToGemini(audioMessage);
        } catch (err) {
            console.error('Audio processing failed:', err);
        }
    }

    interrupt() {
        if (this.isConnected) {
            this.sendToGemini({
                clientContent: { turnComplete: true, turns: [] }
            });
        }
    }

    close() {
        if (this.geminiWs) {
            this.geminiWs.close();
            this.geminiWs = null;
        }
        this.isConnected = false;
    }
}

// Handle WebSocket connections from clients
wss.on('connection', (ws) => {
    console.log('New client connected');
    let session = null;

    ws.on('message', async (message) => {
        try {
            const data = JSON.parse(message);

            switch(data.type) {
                case 'start':
                    if (!session) {
                        session = new GeminiLiveSession(ws);
                        await session.connect();
                    }
                    break;
                case 'audio':
                    if (session) session.sendAudio(data.data);
                    break;
                case 'interrupt':
                    if (session) session.interrupt();
                    break;
                case 'stop':
                    if (session) { session.close(); session = null; }
                    break;
            }
        } catch (error) {
            console.error('Error handling client message:', error);
            ws.send(JSON.stringify({
                type: 'error',
                message: 'Failed to process request'
            }));
        }
    });

    ws.on('close', () => {
        console.log('Client disconnected');
        if (session) { session.close(); session = null; }
    });

    ws.on('error', (error) => {
        console.error('Client WebSocket error:', error);
    });
});

// API Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash-preview-native-audio-dialog',
        apiKeySet: !!GEMINI_API_KEY
    });
});

// Start server
server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════╗
║     🏍️  Revolt Voice Chat Server  🏍️      ║
╚══════════════════════════════════════════╝

🌐 Server: http://localhost:${PORT}
🔌 WebSocket: ws://localhost:${PORT}
❤️  Health: http://localhost:${PORT}/health

📦 Model: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash-preview-native-audio-dialog'}
🔑 API Key: ${GEMINI_API_KEY ? 'Configured ✅' : 'Missing ❌'}

Ready to connect to Rev!
    `);
});
