#!/usr/bin/env node

/**
 * OSC Machine - Hydra Bridge Server
 *
 * Receives OSC messages and broadcasts them to Hydra via WebSocket
 *
 * Usage:
 *   npm install
 *   npm start
 *
 * Then in Hydra, include the osc-machine library and connect!
 */

const osc = require('osc');
const WebSocket = require('ws');

// Configuration
const OSC_PORT = 57121;
const WS_PORT = 8080;

// Store OSC values
const oscValues = {};

// Create WebSocket server
const wss = new WebSocket.Server({ port: WS_PORT });

console.log(`🎨 OSC Machine Hydra Bridge`);
console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

// Track connected clients
let clientCount = 0;

wss.on('connection', (ws) => {
  clientCount++;
  console.log(`✓ Hydra client connected (${clientCount} total)`);

  // Send current state to new client
  ws.send(JSON.stringify({
    type: 'state',
    values: oscValues
  }));

  ws.on('close', () => {
    clientCount--;
    console.log(`✗ Hydra client disconnected (${clientCount} remaining)`);
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err.message);
  });
});

// Create OSC UDP Port
const udpPort = new osc.UDPPort({
  localAddress: "0.0.0.0",
  localPort: OSC_PORT,
  metadata: true
});

udpPort.on("ready", () => {
  console.log(`✓ OSC listening on port ${OSC_PORT}`);
  console.log(`✓ WebSocket listening on port ${WS_PORT}`);
  console.log(`\nReady for connections!`);
  console.log(`\nSend OSC to: localhost:${OSC_PORT}`);
  console.log(`Connect Hydra to: ws://localhost:${WS_PORT}`);
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
});

udpPort.on("message", (oscMsg) => {
  const path = oscMsg.address;
  const args = oscMsg.args.map(arg => arg.value);

  // Store value
  oscValues[path] = args;

  // Log message (throttle output for readability)
  if (Math.random() < 0.1 || !path.includes('lfo')) {
    console.log(`OSC: ${path} ${JSON.stringify(args)}`);
  }

  // Broadcast to all connected clients
  const message = JSON.stringify({
    type: 'osc',
    path: path,
    args: args
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
});

udpPort.on("error", (err) => {
  console.error("OSC Error:", err.message);
});

// Start listening
udpPort.open();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nShutting down...');
  udpPort.close();
  wss.close();
  process.exit(0);
});

// Keep alive - send ping every 30 seconds
setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.ping();
    }
  });
}, 30000);
