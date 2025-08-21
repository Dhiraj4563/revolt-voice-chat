Revolt Motors Voice Chat - Gemini Live API Implementation
A real-time voice chat interface that replicates the functionality of Revolt Motors' voice assistant using Google's Gemini Live API.

🚀 Features
Real-time Voice Interaction: Natural conversational interface with low latency (1-2 seconds)
Interruption Support: Users can interrupt the AI mid-response
Multi-language Support: Handles various languages naturally
Server-to-Server Architecture: Secure backend implementation
Mobile & Desktop Responsive: Works seamlessly across devices
Mute/Unmute Controls: User-friendly audio controls
📋 Prerequisites
Node.js 18.0 or higher
npm or yarn package manager
Google AI Studio API Key
Modern web browser with WebRTC support
🔧 Installation
Clone the repository
bash
git clone https://github.com/yourusername/revolt-voice-chat.git
cd revolt-voice-chat
Install dependencies
bash
npm install
Set up environment variables
Create a .env file in the root directory:

env
# Required
GEMINI_API_KEY=your_gemini_api_key_here

# Optional (for development)
PORT=3000
GEMINI_MODEL=models/gemini-2.0-flash-exp  # Use for testing to avoid rate limits

# For production use:
# GEMINI_MODEL=models/gemini-2.5-flash-preview-native-audio-dialog
Get your Gemini API Key
Visit Google AI Studio
Create a new API key
Copy and paste it into your .env file
🏗️ Project Structure
revolt-voice-chat/
├── server.js                 # Main server file
├── server-improved.js        # Enhanced server with proper streaming
├── package.json             # Node.js dependencies
├── .env                     # Environment variables (create this)
├── public/                  # Static files
│   └── index.html          # Frontend interface
└── README.md               # Documentation
🚀 Running the Application
Development Mode
bash
npm run dev
This uses nodemon for auto-reloading during development.

Production Mode
bash
npm start
Access the Application
Open your browser and navigate to:

Local: http://localhost:3000
Network: http://your-ip:3000
🎯 Usage Instructions
Start a Conversation
Click the microphone button
Allow microphone permissions when prompted
Start speaking naturally
During Conversation
The AI will respond in real-time
You can interrupt at any time by speaking
Use the Mute button to disable audio output
Click Stop to end the session
System Behavior
Green indicator: Listening to your voice
Blue indicator: AI is speaking
Red indicator: Error state
🔄 Model Configuration
Development Testing
For extensive testing without hitting rate limits:

javascript
// In .env file
GEMINI_MODEL=models/gemini-2.0-flash-exp
Production Deployment
For the full audio dialog experience:

javascript
// In .env file
GEMINI_MODEL=models/gemini-2.5-flash-preview-native-audio-dialog
📝 System Instructions
The AI assistant "Rev" is configured to:

Provide information about Revolt Motors electric motorcycles
Discuss features like AI-enabled technology and swappable batteries
Help with test ride bookings and dealership locations
Explain pricing, EMI options, and availability
Promote environmental benefits of electric mobility
🛠️ Technical Implementation
Backend (Node.js/Express)
WebSocket server for real-time communication
Integration with Gemini Live API
Audio streaming and processing
Session management
Frontend (HTML/JavaScript)
WebRTC for audio capture
WebSocket client for bidirectional communication
Responsive UI with visual feedback
Audio playback management
🐛 Troubleshooting
Common Issues
Microphone Not Working
Check browser permissions
Ensure HTTPS connection (required for WebRTC)
Try a different browser
High Latency
Check network connection
Consider using a closer API endpoint
Optimize audio chunk size
Rate Limit Errors
Switch to development model for testing
Implement request throttling
Consider upgrading API plan
WebSocket Connection Failed
Check firewall settings
Verify server is running
Check console for error messages
📊 Performance Optimization
Audio Chunk Size: 100ms chunks for optimal latency
Compression: Uses Opus codec for efficient streaming
Buffering: Implements audio queue for smooth playback
Error Recovery: Automatic reconnection on disconnection
🔒 Security Considerations
API keys stored in environment variables
Server-to-server architecture prevents key exposure
CORS configured for production deployment
Input validation and sanitization
📚 API Documentation
WebSocket Messages
Client to Server:

javascript
// Start session
{ type: 'start' }

// Send audio
{ type: 'audio', data: 'base64_audio_data' }

// Interrupt
{ type: 'interrupt' }

// Stop session
{ type: 'stop' }
Server to Client:

javascript
// Audio response
{ type: 'audio', data: 'base64_audio_data' }

// Text transcription
{ type: 'text', data: 'transcribed_text' }

// Status update
{ type: 'status', status: 'ready|listening|speaking', message: 'status_message' }

// Error
{ type: 'error', message: 'error_description' }
🚀 Deployment
Heroku
bash
heroku create your-app-name
heroku config:set GEMINI_API_KEY=your_api_key
git push heroku main
Railway
bash
railway login
railway init
railway add
railway up
Docker
dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
📝 Testing Checklist
 Voice input captures correctly
 AI responds within 1-2 seconds
 Interruption works mid-response
 Mute/unmute functions properly
 Session ends cleanly
 Error states handled gracefully
 Works on mobile devices
 Multi-language support verified
🤝 Contributing
Fork the repository
Create a feature branch
Commit your changes
Push to the branch
Open a Pull Request
📄 License
MIT License - feel free to use this project for your needs.

🔗 Resources
Gemini Live API Documentation
Google AI Studio
Interactive Playground
WebSocket Documentation
WebRTC Guide
📧 Support
For issues or questions, please open an issue in the GitHub repository.

Built with ❤️ using Gemini Live API

