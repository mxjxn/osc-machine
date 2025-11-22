# OSC Machine - Hydra Integration

Real-time OSC control for Hydra live visuals. Perfect for live coding performances, VJing, and interactive installations.

## Overview

This component bridges SuperCollider (or any OSC source) to [Hydra](https://hydra.ojack.xyz/) for real-time visual control. Unlike the Blender component which works with recorded scores, this enables **live, immediate visual feedback** from your audio.

**Architecture:**
```
SuperCollider → OSC (UDP) → Bridge Server → WebSocket → Hydra (Browser)
```

## Quick Start

### 1. Start the Bridge Server

```bash
cd hydra/bridge
npm install
npm start
```

You should see:
```
🎨 OSC Machine Hydra Bridge
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ OSC listening on port 57121
✓ WebSocket listening on port 8080

Ready for connections!
```

### 2. Set Up Hydra

Open [Hydra](https://hydra.ojack.xyz/) in your browser.

Paste the OSC Machine library (`lib/osc-machine.js`) into Hydra, then:

```javascript
// Create and connect
osc = new OSCMachine()
osc.connect()

// Use OSC values in your visuals!
osc4(60, 0.1, () => osc.get('/lfo1') * 2)
  .color(
    () => osc.get('/color/r', 0, 1),
    () => osc.get('/color/g', 0, 0.5),
    () => osc.get('/color/b', 0, 0.8)
  )
  .out()
```

### 3. Send OSC from SuperCollider

```supercollider
// Create NetAddr pointing to bridge
~hydra = NetAddr("127.0.0.1", 57121);

// Send values
~hydra.sendMsg('/lfo1', sin(Main.elapsedTime * 2));
~hydra.sendMsg('/color/r', 1.0);
~hydra.sendMsg('/color/g', 0.5);
~hydra.sendMsg('/color/b', 0.8);
```

## Installation

### Bridge Server

**Requirements:**
- Node.js 16+
- npm or yarn

**Install:**
```bash
cd hydra/bridge
npm install
```

**Run:**
```bash
npm start
```

**Development mode** (auto-restart on changes):
```bash
npm run dev
```

### Hydra Library

Two ways to load the library:

**Option 1: Paste directly into Hydra**
1. Open `lib/osc-machine.js`
2. Copy entire contents
3. Paste into Hydra
4. Run it
5. Create instance: `osc = new OSCMachine()`

**Option 2: Load from URL** (if self-hosting)
```javascript
// In Hydra
await loadScript('http://localhost:8000/osc-machine.js')
osc = new OSCMachine()
```

## API Reference

### OSCMachine Class

#### Constructor
```javascript
osc = new OSCMachine(url = 'ws://localhost:8080')
```

#### Methods

**`connect()`**
Connect to the bridge server.

```javascript
osc.connect()
```

**`get(path, index = 0, defaultValue = 0)`**
Get an OSC value.

```javascript
osc.get('/lfo1')           // First arg of /lfo1
osc.get('/position', 0)    // First arg (x)
osc.get('/position', 1)    // Second arg (y)
osc.get('/position', 2)    // Third arg (z)
osc.get('/missing', 0, 0.5) // Returns 0.5 if not found
```

**`getAll(path)`**
Get all arguments for a path.

```javascript
osc.getAll('/position')  // [x, y, z]
```

**`has(path)`**
Check if path has received messages.

```javascript
if (osc.has('/note')) {
  // Do something
}
```

**`on(path, callback)`**
Listen for OSC messages.

```javascript
osc.on('/kick', (args) => {
  console.log('Kick!', args)
  // Trigger visual effect
})
```

**`map(path, index, inMin, inMax, outMin, outMax)`**
Map OSC value to a range.

```javascript
// Map /note (60-84) to rotation (0-6.28)
osc.map('/note', 0, 60, 84, 0, 6.28)
```

**`norm(path, index = 0, min = 0, max = 1)`**
Normalize to 0-1 range.

```javascript
// Normalize MIDI velocity (0-127) to 0-1
osc.norm('/velocity', 0, 0, 127)
```

**`smooth(path, index = 0, smoothing = 0.9)`**
Smooth values over time.

```javascript
// Smooth /lfo1 to reduce jitter
osc.smooth('/lfo1', 0, 0.95)  // Higher = smoother
```

**`paths()`**
Get all current OSC paths.

```javascript
osc.paths()  // ['/lfo1', '/note', '/velocity', ...]
```

**`print()`**
Print current state to console.

```javascript
osc.print()
```

**`setDebug(enabled)`**
Enable/disable debug logging.

```javascript
osc.setDebug(true)  // Log all OSC messages
```

## Usage Patterns

### Basic LFO Control

**SuperCollider:**
```supercollider
~hydra = NetAddr("127.0.0.1", 57121);

Task({
  loop {
    var t = Main.elapsedTime;
    ~hydra.sendMsg('/lfo1', sin(t * 2));
    ~hydra.sendMsg('/lfo2', cos(t * 3));
    (1/30).wait;
  }
}).play;
```

**Hydra:**
```javascript
osc4(60, 0.1, () => osc.get('/lfo1') * 2)
  .rotate(() => osc.get('/lfo2') * 3.14)
  .out()
```

### Note-Reactive Visuals

**SuperCollider:**
```supercollider
Pbind(
  \midinote, Pseq([60, 64, 67, 72], inf),
  \dur, 0.25,
  \callback, Pfunc({ |e|
    ~hydra.sendMsg('/note', e[\midinote]);
    ~hydra.sendMsg('/velocity', e[\amp] * 127);
  })
).play;
```

**Hydra:**
```javascript
shape(() => Math.floor(osc.get('/note', 0, 60) / 12))
  .scale(() => 1 + osc.get('/velocity') / 127)
  .color(
    () => osc.norm('/note', 0, 60, 84),
    0.5,
    0.8
  )
  .out()
```

### Event Triggers

**SuperCollider:**
```supercollider
// Send trigger on kick
~hydra.sendMsg('/kick', 1);
```

**Hydra:**
```javascript
let kickFlash = 0

osc.on('/kick', () => {
  kickFlash = 1.0
})

setInterval(() => {
  kickFlash *= 0.9  // Decay
}, 30)

osc4(60, 0.1)
  .blend(solid(1, 1, 1), () => kickFlash * 0.5)
  .out()
```

### Multi-Parameter Control

**SuperCollider:**
```supercollider
~hydra.sendMsg('/position', x, y, z);
~hydra.sendMsg('/color', r, g, b);
~hydra.sendMsg('/params', freq, sync, offset);
```

**Hydra:**
```javascript
shape(4)
  .scrollX(() => osc.get('/position', 0))
  .scrollY(() => osc.get('/position', 1))
  .color(
    () => osc.get('/color', 0),
    () => osc.get('/color', 1),
    () => osc.get('/color', 2)
  )
  .out()
```

## Examples

The `examples/` directory contains:

- **`01-basic.js`** - Basic OSC usage in Hydra
- **`02-music-reactive.js`** - Music-reactive patterns
- **`03-advanced.js`** - Advanced techniques and compositions
- **`supercollider-live.scd`** - SuperCollider live coding examples

## Tips & Best Practices

### Performance

**Update Rate:**
- Visual LFOs: 30-60 FPS is smooth
- Trigger events: Send immediately
- Audio analysis: 20-30 FPS usually enough

**SuperCollider example:**
```supercollider
// 30 FPS update
Task({ loop { /* send OSC */ (1/30).wait }}).play;
```

### Smoothing

Use `smooth()` for jittery values:

```javascript
// Without smoothing - jittery
.rotate(() => osc.get('/lfo1'))

// With smoothing - smooth
.rotate(() => osc.smooth('/lfo1', 0, 0.95))
```

Higher smoothing value = smoother but slower response.

### Organization

Use hierarchical OSC paths:

```supercollider
// Good - organized
~hydra.sendMsg('/bass/note', note);
~hydra.sendMsg('/bass/amp', amp);
~hydra.sendMsg('/melody/note', note);
~hydra.sendMsg('/melody/amp', amp);

// Also good - grouped parameters
~hydra.sendMsg('/position', x, y, z);
~hydra.sendMsg('/color', r, g, b);
```

### Normalization

Normalize values in SuperCollider for easier Hydra use:

```supercollider
// Send normalized (0-1) values
~hydra.sendMsg('/lfo1', sin(t) * 0.5 + 0.5);  // 0-1
~hydra.sendMsg('/velocity', vel / 127);        // 0-1
~hydra.sendMsg('/pitch', (note - 60) / 24);    // 0-1 for 2 octaves
```

Then in Hydra:
```javascript
.rotate(() => osc.get('/lfo1') * 6.28)  // 0-1 → 0-2π
```

### Performance Modes

Create different "scenes" for live performances:

```javascript
let scenes = {
  intro: () => { /* visual code */ },
  verse: () => { /* visual code */ },
  chorus: () => { /* visual code */ }
}

osc.on('/scene', (args) => {
  const scene = ['intro', 'verse', 'chorus'][Math.floor(args[0])]
  scenes[scene]()
})
```

## Troubleshooting

### Bridge Server Won't Start

**Error: `EADDRINUSE`**
- Port 8080 or 57121 is in use
- Change ports in `server.js`

**Error: `Cannot find module`**
- Run `npm install` first

### Hydra Won't Connect

**Check:**
1. Bridge server is running
2. Correct WebSocket URL (`ws://localhost:8080`)
3. Browser console for errors (F12)
4. Firewall settings

**Test connection:**
```javascript
osc = new OSCMachine()
osc.connect()
// Look for: "✓ OSC Machine: Connected!"
```

### No Visuals Updating

**Check:**
1. OSC messages being sent (check bridge server console)
2. OSC paths match exactly (case-sensitive!)
3. Argument indices are correct (0-based)
4. Default values are reasonable

**Debug:**
```javascript
osc.setDebug(true)  // Log all messages
osc.print()         // Print current values
osc.paths()         // List all paths
```

### Visuals Are Jittery

**Solutions:**
1. Increase OSC send rate (60 FPS recommended)
2. Use `smooth()` function
3. Reduce network latency (use localhost)

```javascript
// Instead of:
.rotate(() => osc.get('/lfo1'))

// Try:
.rotate(() => osc.smooth('/lfo1', 0, 0.9))
```

## Advanced Topics

### Multiple Hydra Instances

The bridge supports multiple connections. Open Hydra in multiple browsers/tabs:

```javascript
// Each connects independently
osc = new OSCMachine()
osc.connect()
```

All receive the same OSC data.

### Custom Bridge Server

Modify `bridge/server.js` to:
- Change ports
- Filter/transform messages
- Add logging
- Record OSC data

### Remote Control

Run bridge on one machine, Hydra on another:

```javascript
// On remote machine, connect to bridge IP
osc = new OSCMachine('ws://192.168.1.100:8080')
osc.connect()
```

Make sure firewall allows connections!

### Recording Sessions

The bridge logs OSC messages. Redirect to file:

```bash
npm start > session.log 2>&1
```

Or modify `server.js` to save messages to JSON (similar to OSCRecorder).

## Integration with Other Tools

### Sending OSC from Other Sources

Any tool can send OSC to port 57121:

- **Max/MSP**: Use `udpsend` object
- **Processing**: Use oscP5 library
- **Python**: Use `python-osc` library
- **TouchOSC**: Set destination to bridge IP:57121

### Hydra in Other Contexts

**Atom Hydra:**
- Install atom-hydra package
- Use same library and connection

**Hydra-REPL:**
- Use in terminal environment
- Same WebSocket connection

## Performance Optimization

### Reduce Latency

1. **Use localhost**: Don't send over network unless needed
2. **Reduce OSC rate**: 30 FPS is usually smooth enough
3. **Batch messages**: Use OSC bundles if supported
4. **Simplify visuals**: Complex Hydra code = lower FPS

### CPU Usage

**Bridge Server**: Very lightweight (<1% CPU typically)
**Hydra**: Depends on visual complexity

If Hydra is slow:
- Reduce buffer count
- Simplify modulation chains
- Lower resolution (click settings in Hydra)

## See Also

- [Hydra Documentation](https://hydra.ojack.xyz/docs/)
- [SuperCollider OSC Guide](https://doc.sccode.org/Guides/OSC_communication.html)
- [Main README](../README.md) - Project overview
- [Blender Component](../blender-addon/README.md) - For rendered videos

## Credits

Built for live coders, VJs, and audiovisual performers!

**Hydra** by [Olivia Jack](https://github.com/ojack/hydra)
**OSC Machine** by the OSC Machine project

Happy live coding! 🎵✨🎨
