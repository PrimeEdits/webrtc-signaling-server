const WebSocket = require('ws');
const { nanoid } = require('nanoid');

// Use the port provided by the hosting environment, or 3000 for local testing
const PORT = process.env.PORT || 3000;

const wss = new WebSocket.Server({ port: PORT });

// A map to store clients, keyed by their unique call ID
const clients = new Map();

console.log(`Signaling server started on port ${PORT}`);

wss.on('connection', (ws) => {
    // Generate a short, unique, user-friendly ID for the new client
    const clientId = nanoid(10); // e.g., 'zY8bC-d_1g'
    clients.set(clientId, ws);

    console.log(`Client connected with ID: ${clientId}`);

    // Send the new client its unique ID
    ws.send(JSON.stringify({ type: 'your-id', id: clientId }));

    ws.on('message', (message) => {
        let parsedMessage;
        try {
            parsedMessage = JSON.parse(message);
        } catch (e) {
            console.error('Failed to parse message:', message);
            return;
        }

        const targetId = parsedMessage.target;
        const targetClient = clients.get(targetId);

        if (targetClient && targetClient.readyState === WebSocket.OPEN) {
            // Add the sender's ID to the message so the recipient knows who it's from
            parsedMessage.from = clientId;
            // Forward the message to the intended target
            targetClient.send(JSON.stringify(parsedMessage));
        } else {
            console.log(`Target client ${targetId} not found or not open.`);
            ws.send(JSON.stringify({ type: 'error', message: `Call recipient ${targetId} not found.` }));
        }
    });

    ws.on('close', () => {
        console.log(`Client disconnected: ${clientId}`);
        clients.delete(clientId);
    });

    ws.on('error', (error) => {
        console.error(`Error for client ${clientId}:`, error);
        clients.delete(clientId);
    });
});