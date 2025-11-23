/**
 * OSC Machine - Basic Hydra Example
 *
 * This example shows the basics of using OSC with Hydra
 *
 * Setup:
 *   1. Start the bridge server: cd hydra/bridge && npm start
 *   2. Open Hydra (https://hydra.ojack.xyz/)
 *   3. Paste osc-machine.js library into Hydra
 *   4. Paste this script
 *   5. Send OSC from SuperCollider (see supercollider example)
 */

// Create OSC Machine instance
osc = new OSCMachine()
osc.connect()

// Wait a moment for connection, then start visuals...

// Basic usage: use OSC values directly in Hydra functions
// This creates an oscillator where frequency is controlled by /lfo1
osc4(60, 0.1, () => osc.get('/lfo1') * 2)
  .color(1, 0.5, 0.8)
  .out()

// Map multiple OSC values to different parameters
// /color/r, /color/g, /color/b control the color
osc4(60, 0.1, () => osc.get('/lfo1') * 2)
  .color(
    () => osc.get('/color/r', 0, 1),    // red from /color/r
    () => osc.get('/color/g', 0, 0.5),  // green from /color/g
    () => osc.get('/color/b', 0, 0.8)   // blue from /color/b
  )
  .out()

// Use OSC to control rotation and scale
osc4(40, 0.1, 1)
  .rotate(() => osc.get('/rotation') * 3.14)
  .scale(() => osc.get('/scale', 0, 1))
  .color(1, 0.8, 0.6)
  .out()

// Combine multiple OSC-controlled effects
osc4(
    () => osc.get('/freq', 0, 60),      // frequency
    () => osc.get('/sync', 0, 0.1),     // sync
    () => osc.get('/offset', 0, 0)      // offset
  )
  .rotate(() => osc.get('/rotation') * 6.28)
  .modulateScale(
    osc4(8, 0.1),
    () => osc.get('/modulation', 0, 0.5)
  )
  .color(
    () => osc.get('/color/r', 0, 1),
    () => osc.get('/color/g', 0, 0.5),
    () => osc.get('/color/b', 0, 0.8)
  )
  .out()
