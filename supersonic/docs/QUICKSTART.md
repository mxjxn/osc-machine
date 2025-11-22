# SuperSonic Quick Start Guide

Get started with browser-based audiovisual live coding using SuperSonic + OSC Machine + Hydra.

## What You'll Build

A complete in-browser audiovisual instrument:
- **Audio**: SuperSonic (SuperCollider in browser)
- **Visuals**: Hydra (live coding visuals)
- **Communication**: OSC (via OSC Machine)
- **Result**: Real-time audiovisual performance

## Prerequisites

- Modern web browser (Chrome, Firefox, Edge, Safari)
- Text editor
- (Optional) Local web server

## Option 1: All-in-One Page (Easiest)

Just open `demos/complete-setup.html` in your browser!

**Features:**
- ✅ No installation
- ✅ No server needed
- ✅ Works offline
- ✅ Everything in one file

**Limitations:**
- Can't share with others easily
- No recording to Blender

## Option 2: With OSC Machine Bridge

For multi-client or recording:

### Step 1: Start the Bridge

```bash
cd osc-machine/hydra/bridge
npm install
npm start
```

### Step 2: Open SuperSonic Page

Create `my-supersonic.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>SuperSonic OSC</title>
</head>
<body>
  <h1>SuperSonic → OSC Machine</h1>
  <button id="play">Play Note</button>

  <script>
    // Connect to OSC Machine bridge
    const ws = new WebSocket('ws://localhost:8080');

    ws.onopen = () => {
      console.log('Connected to OSC Machine!');
    };

    function sendOSC(path, ...args) {
      ws.send(JSON.stringify({
        type: 'osc',
        path: path,
        args: args
      }));
    }

    document.getElementById('play').onclick = () => {
      // Play audio (SuperSonic code here)
      playNote(60);

      // Send OSC
      sendOSC('/note', 60);
      sendOSC('/velocity', 0.8);
    };

    // Stub for SuperSonic
    function playNote(note) {
      console.log('Playing note:', note);
      // Replace with actual SuperSonic code
    }
  </script>
</body>
</html>
```

### Step 3: Open Hydra

1. Go to [hydra.ojack.xyz](https://hydra.ojack.xyz/)
2. Paste OSC Machine library
3. Connect:

```javascript
osc = new OSCMachine()
osc.connect()

// React to notes
shape(() => Math.floor(osc.get('/note', 0, 60) / 12))
  .out()
```

## Quick Patterns

### Pattern 1: Note Sequencer

```javascript
// In SuperSonic page
const notes = [60, 64, 67, 72];
let step = 0;

setInterval(() => {
  const note = notes[step % notes.length];

  playNote(note); // SuperSonic
  sendOSC('/note', note);

  step++;
}, 500);
```

```javascript
// In Hydra
osc4(() => osc.get('/note', 0, 60), 0.1)
  .out()
```

### Pattern 2: Mouse Control

```html
<!-- In SuperSonic page -->
<canvas id="pad" width="400" height="400"></canvas>

<script>
const canvas = document.getElementById('pad');
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;

  const note = Math.floor(x * 24) + 60;
  const velocity = y;

  playNote(note, velocity);
  sendOSC('/note', note);
  sendOSC('/velocity', velocity);
});
</script>
```

```javascript
// In Hydra
osc4(60, 0.1, () => osc.get('/velocity', 0, 0.5) * 2)
  .color(
    () => osc.get('/velocity', 0, 1),
    () => 1 - osc.get('/velocity', 0, 0),
    0.8
  )
  .out()
```

### Pattern 3: LFO-Driven

```javascript
// In SuperSonic page
function updateLFOs() {
  const t = performance.now() / 1000;

  sendOSC('/lfo1', Math.sin(t * 2));
  sendOSC('/lfo2', Math.cos(t * 3));

  // Use in synthesis
  // setFilterCutoff(lfo1 * 1000 + 2000);

  requestAnimationFrame(updateLFOs);
}
updateLFOs();
```

```javascript
// In Hydra
osc4(40, 0.1)
  .rotate(() => osc.smooth('/lfo1', 0, 0.95) * 3.14)
  .modulateScale(
    osc4(8, 0),
    () => osc.smooth('/lfo2', 0, 0.9)
  )
  .out()
```

## Common Issues

### "AudioContext was not allowed to start"

**Solution**: User must interact with page first. Add a "Start" button:

```javascript
document.getElementById('start').onclick = async () => {
  const audioContext = new AudioContext();
  await audioContext.resume();
  console.log('Audio ready!');
};
```

### "WebSocket connection failed"

**Solutions:**
1. Check bridge is running: `npm start` in `hydra/bridge`
2. Check URL: `ws://localhost:8080` (not `http://`)
3. Use direct mode (no bridge) for single page

### Visuals not updating

**Solutions:**
1. Check OSC values in console: `osc.print()`
2. Check paths match exactly (case-sensitive)
3. Enable debug: `osc.setDebug(true)`

## Next Steps

1. **Try the demos**: Open `demos/complete-setup.html`
2. **Read the docs**: See `supersonic/README.md`
3. **Experiment**: Modify examples, create your own
4. **Share**: Deploy to GitHub Pages or similar

## Resources

- [SuperSonic Demo](https://sonic-pi.net/supersonic/demo.html)
- [SuperSonic GitHub](https://github.com/samaaron/supersonic)
- [Hydra Documentation](https://hydra.ojack.xyz/docs/)
- [OSC Machine Main Docs](../../README.md)

## Tips

1. **Start simple**: Get one note → one visual working first
2. **Use console**: `console.log()` is your friend
3. **Test separately**: Audio works? Visuals work? Then combine
4. **Browser devtools**: F12 to see errors and debug
5. **Save often**: Bookmark working versions

Happy coding! 🎵✨🌐
