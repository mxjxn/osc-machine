# SuperSonic Integration with OSC Machine

Integration guide for using [SuperSonic](https://github.com/samaaron/supersonic) (SuperCollider in the browser) with OSC Machine.

## About SuperSonic

**SuperSonic** is Sam Aaron's WebAssembly port of SuperCollider's powerful `scsynth` synthesis engine for web browsers.

**Key Features:**
- 🌐 **Runs in the browser** - No desktop installation needed
- ⚡ **AudioWorklet-based** - Real-time, high-priority audio processing
- 🎹 **Full OSC API** - Complete OSC support for control
- 🔧 **SuperCollider synths** - Use actual SuperCollider SynthDefs
- 🚀 **Fast & Efficient** - WebAssembly performance
- 📦 **Embeddable** - Add to any web page

**Resources:**
- [GitHub Repository](https://github.com/samaaron/supersonic)
- [Live Demo](https://sonic-pi.net/supersonic/demo.html)
- [CDM Article](https://cdm.link/supersonic-supercollider-for-web/)

## Why SuperSonic + OSC Machine?

### **All-in-Browser Audiovisual Coding! 🎨**

```
Browser Tab:
├── SuperSonic (audio) ───> OSC
├── OSC Machine Bridge    <───┘
└── Hydra (visuals)       <─── WebSocket
```

**Advantages:**
1. **No Installation**: Everything runs in the browser
2. **Portable**: Share a URL, instant collaboration
3. **Low Latency**: Both audio and visuals in same process
4. **Education**: Perfect for workshops and teaching
5. **Prototyping**: Quick experimentation without setup

## Integration Architecture

### Option 1: All-in-Browser (Minimal Latency)

```
┌─────────────────────────────────┐
│        Browser Tab              │
│                                 │
│  SuperSonic ──> OSC ──> Hydra  │
│     (audio)            (visual) │
│                                 │
│  Direct communication via       │
│  JavaScript (no bridge needed!) │
└─────────────────────────────────┘
```

**Latency**: <1ms (in-process)

### Option 2: Bridge for Multiple Clients

```
Browser 1: SuperSonic → OSC → Bridge → WebSocket
                                 ↓
Browser 2: Hydra              ←──┘
Browser 3: Hydra              ←──┘
Blender: Recording            ←──┘
```

**Latency**: 2-5ms
**Use case**: Multiple visual artists, recording

### Option 3: Hybrid (SuperSonic + SuperCollider)

```
SuperSonic (browser) ──┐
                        ├──> Bridge ──> Hydra + Recording
SuperCollider (native)─┘
```

**Use case**: Best of both worlds

## Quick Start

### 1. Basic SuperSonic Setup

```html
<!DOCTYPE html>
<html>
<head>
  <title>SuperSonic + OSC Machine</title>
</head>
<body>
  <h1>SuperSonic → OSC Machine → Hydra</h1>

  <button id="start">Start Audio</button>
  <button id="playNote">Play Note</button>

  <script type="module">
    // Import SuperSonic (adjust path as needed)
    import { SuperSonic } from './supersonic.js';

    let sonic;

    document.getElementById('start').onclick = async () => {
      sonic = new SuperSonic();
      await sonic.start();
      console.log('SuperSonic ready!');
    };

    document.getElementById('playNote').onclick = () => {
      if (sonic) {
        // Play a note and send OSC
        sonic.playNote(60, 0.8);

        // Send OSC to visuals
        sendOSC('/note', 60);
        sendOSC('/velocity', 0.8);
      }
    };

    function sendOSC(path, ...args) {
      // Option 1: Direct to Hydra (same page)
      if (window.oscReceiver) {
        window.oscReceiver.receive(path, args);
      }

      // Option 2: Via bridge (WebSocket)
      if (window.oscBridge) {
        window.oscBridge.send(path, args);
      }
    }
  </script>
</body>
</html>
```

### 2. Integration with Hydra (Same Page)

```javascript
// SuperSonic + Hydra in same page!

// Initialize SuperSonic
const sonic = new SuperSonic();
await sonic.start();

// Create OSC receiver for Hydra
window.oscValues = {};

window.oscReceiver = {
  receive: (path, args) => {
    oscValues[path] = args;
  }
};

// Helper to get OSC values
function osc(path, index = 0, defaultVal = 0) {
  return oscValues[path]?.[index] ?? defaultVal;
}

// Hydra visual
osc4(60, 0.1, () => osc('/note', 0, 60) / 60)
  .color(
    () => osc('/color', 0, 1),
    () => osc('/color', 1, 0.5),
    () => osc('/color', 2, 0.8)
  )
  .out();

// Play music and update visuals
setInterval(() => {
  const note = Math.floor(Math.random() * 24) + 60;

  // Play sound
  sonic.playNote(note);

  // Send to visuals
  sendOSC('/note', note);
  sendOSC('/color', Math.random(), Math.random(), Math.random());
}, 500);
```

### 3. Integration with OSC Machine Bridge

For multi-client or recording scenarios:

```javascript
// Connect to OSC Machine bridge
const ws = new WebSocket('ws://localhost:8080');

ws.onopen = () => {
  console.log('Connected to OSC Machine bridge');
};

// Send OSC via bridge
function sendOSCBridge(path, ...args) {
  const message = JSON.stringify({
    type: 'osc',
    path: path,
    args: args
  });
  ws.send(message);
}

// Play note and send OSC
sonic.playNote(60);
sendOSCBridge('/note', 60);
```

## Complete Examples

### Example 1: Simple Synth with Visual Feedback

See `examples/01-simple-synth.html` for a complete working example.

**Features:**
- Play notes with keyboard or mouse
- Real-time visual response
- All in one HTML file
- No installation required

### Example 2: Pattern Sequencer

See `examples/02-pattern-sequencer.html`

**Features:**
- Step sequencer in the browser
- Pattern visualization in Hydra
- Save/load patterns
- Export to OSC recording

### Example 3: Multi-User Jam Session

See `examples/03-multi-user.html`

**Setup:**
- Person 1: SuperSonic (audio)
- Person 2-N: Hydra instances (visuals)
- All connected via OSC Machine bridge

## SuperSonic Patterns

### Playing Notes

```javascript
// Simple note
sonic.playNote(60, 0.8, 0.5); // note, velocity, duration

// With OSC
sonic.playNote(note, vel, dur);
sendOSC('/note', note);
sendOSC('/velocity', vel);
```

### Pattern Sequencing

```javascript
const pattern = [60, 64, 67, 72];
let step = 0;

setInterval(() => {
  const note = pattern[step % pattern.length];

  sonic.playNote(note);
  sendOSC('/note', note);
  sendOSC('/step', step);

  step++;
}, 250);
```

### LFO Generation

```javascript
function updateLFOs() {
  const t = performance.now() / 1000;

  const lfo1 = Math.sin(t * 2);
  const lfo2 = Math.cos(t * 3);

  sendOSC('/lfo1', lfo1);
  sendOSC('/lfo2', lfo2);

  // Use in synthesis
  sonic.setParameter('filterCutoff', lfo1 * 1000 + 2000);

  requestAnimationFrame(updateLFOs);
}

updateLFOs();
```

### Event-Based Triggers

```javascript
// Mouse interaction
canvas.addEventListener('click', (e) => {
  const note = Math.floor(e.clientX / canvas.width * 24) + 60;
  const vel = e.clientY / canvas.height;

  sonic.playNote(note, vel);

  sendOSC('/mouse/click', 1);
  sendOSC('/mouse/note', note);
  sendOSC('/mouse/position', e.clientX / canvas.width, e.clientY / canvas.height);
});
```

## Hydra Integration Patterns

### Direct Integration (No Bridge)

```javascript
// In the same HTML page

// SuperSonic setup
const sonic = new SuperSonic();
await sonic.start();

// Shared OSC values
const osc = {
  values: {},
  send: (path, ...args) => {
    osc.values[path] = args;
  },
  get: (path, index = 0, def = 0) => {
    return osc.values[path]?.[index] ?? def;
  }
};

// Play note and send OSC
function playNoteWithVisuals(note, vel) {
  sonic.playNote(note, vel);
  osc.send('/note', note);
  osc.send('/velocity', vel);
}

// Hydra visual
osc4(60, 0.1, () => osc.get('/note', 0, 60) / 60)
  .scale(() => 1 + osc.get('/velocity', 0, 0.5))
  .out();
```

### With OSC Machine Library

```javascript
// Load OSC Machine library for Hydra
const oscMachine = new OSCMachine('ws://localhost:8080');
oscMachine.connect();

// SuperSonic sends via bridge
sonic.on('note', (note, vel) => {
  sendOSCBridge('/note', note, vel);
});

// Hydra receives via OSC Machine
osc4(60, 0.1, () => oscMachine.get('/note', 0, 60) / 60)
  .out();
```

## Use Cases

### 1. **Education & Workshops**
- Share a URL, everyone has the same environment
- No installation, works on any device with browser
- Perfect for teaching synthesis + visuals

### 2. **Live Performances**
- Reliable browser-based setup
- Can run on tablets/phones
- Multiple visual outputs from one audio source

### 3. **Installation Art**
- Kiosk mode in browser
- Touchscreen interactions
- Auto-start, no user intervention needed

### 4. **Prototyping**
- Quick ideas without setup
- Share work instantly via URL
- Iterate fast

### 5. **Collaborative Coding**
- Multiple people, same session
- Each person controls different visual aspect
- Shared audio source

## Advantages Over Desktop SuperCollider

| Feature | Desktop SC | SuperSonic |
|---------|-----------|------------|
| Installation | Required | None - just open browser |
| Platform | OS-specific | Any modern browser |
| Sharing | Send .scd files | Send URL |
| Collaboration | Complex setup | Just share link |
| Mobile | No | Yes (iOS/Android) |
| Portability | Limited | Anywhere with browser |
| Setup Time | Minutes/hours | Seconds |

## Limitations

- **Synth Library**: Limited to WebAssembly-compatible synths
- **Performance**: Slightly less efficient than native
- **Advanced Features**: Some SC features not available yet
- **Audio Input**: Limited browser audio input capabilities

## Technical Details

### OSC Communication

**Option 1: In-Process (Same Page)**
```javascript
// Direct JavaScript calls
// Latency: <1ms
window.oscReceiver.receive(path, args);
```

**Option 2: WebSocket Bridge**
```javascript
// Via OSC Machine bridge
// Latency: 2-5ms
ws.send(JSON.stringify({ type: 'osc', path, args }));
```

### Browser Compatibility

- ✅ Chrome 66+
- ✅ Edge 79+
- ✅ Firefox 76+
- ✅ Safari 14.5+
- ✅ Mobile browsers (with limitations)

### Performance

- **Polyphony**: 32+ voices typical
- **Latency**: 5-20ms (AudioWorklet)
- **CPU**: 10-30% typical (varies by complexity)

## Example Workflows

### Workflow 1: Solo Live Coding

```
┌────────────────────────────┐
│      Browser Tab           │
│                            │
│  SuperSonic + Hydra        │
│  (All-in-one audiovisual)  │
│                            │
│  → Fullscreen to projector │
└────────────────────────────┘
```

### Workflow 2: Audio + Multiple Visuals

```
Browser 1: SuperSonic ──> OSC Bridge
                           ↓
Browser 2: Hydra VJ 1   ←──┤
Browser 3: Hydra VJ 2   ←──┤
Browser 4: Recording    ←──┘
```

### Workflow 3: Workshop/Class

```
Teacher: SuperSonic (shared screen)
           ↓ OSC
Students: Each runs Hydra, interprets same audio
```

## Future Possibilities

- **Tau5 Integration**: SuperSonic will power tau5's web audio
- **Mobile Apps**: Package as PWA for app-like experience
- **WebRTC Audio**: Share audio between browsers
- **AI Generation**: LLMs generating synth code
- **NFT/Blockchain**: On-chain generative audiovisual art

## Getting Started

1. **Try the demo**: [sonic-pi.net/supersonic/demo.html](https://sonic-pi.net/supersonic/demo.html)
2. **Clone the repo**: `git clone https://github.com/samaaron/supersonic`
3. **Check examples**: See `supersonic/examples/` in this repo
4. **Build your own**: Start with `demos/complete-setup.html`

## Resources

### SuperSonic
- [GitHub Repository](https://github.com/samaaron/supersonic)
- [Live Demo](https://sonic-pi.net/supersonic/demo.html)
- [CDM Article](https://cdm.link/supersonic-supercollider-for-web/)
- [Announcement Thread](https://in-thread.sonic-pi.net/t/supersonic-supercolliders-synth-engine-in-the-browser/9889)

### Related
- [Hydra Documentation](https://hydra.ojack.xyz/docs/)
- [OSC Machine Main README](../README.md)
- [SuperCollider](https://supercollider.github.io/)
- [WebAudio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

## Contributing

SuperSonic is an independent project by Sam Aaron. For OSC Machine integration:
- Add examples to `supersonic/examples/`
- Improve documentation
- Share workflows and patterns

---

**Browser-based audiovisual live coding is here!** 🌐🎵✨

No installation, just open and create.
