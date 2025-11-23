# Tau5 + OSC Machine Quick Start

Quick reference for using tau5 with OSC Machine.

## Installation

### 1. Install Tau5

> **Note**: Tau5 is in active development. Check [github.com/samaaron/tau5](https://github.com/samaaron/tau5) for latest installation instructions.

### 2. Install OSC Machine Bridge

```bash
cd osc-machine/hydra/bridge
npm install
```

### 3. Start the Bridge

```bash
npm start
```

You should see:
```
🎨 OSC Machine Hydra Bridge
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ OSC listening on port 57121
✓ WebSocket listening on port 8080
```

## Basic Usage

### In Tau5

```lua
-- Configure OSC output
use_osc "localhost", 57121

-- Send OSC while making music
live_loop :example do
  note = 60
  play note

  -- Send to visuals
  osc "/note", note
  osc "/color", rand, rand, rand

  sleep 0.25
end
```

### In Hydra

1. Open [hydra.ojack.xyz](https://hydra.ojack.xyz/)
2. Paste `osc-machine/hydra/lib/osc-machine.js`
3. Run it
4. Connect and visualize:

```javascript
osc = new OSCMachine()
osc.connect()

osc4(60, 0.1, () => osc.get('/note', 0, 60) / 60)
  .color(
    () => osc.get('/color', 0, 1),
    () => osc.get('/color', 1, 0.5),
    () => osc.get('/color', 2, 0.8)
  )
  .out()
```

## Common Patterns

### Send Note Data

```lua
osc "/note", midi_note
osc "/velocity", velocity  # 0-1
osc "/duration", duration
```

### Send Position/Transform

```lua
osc "/position", x, y, z
osc "/rotation", rx, ry, rz
osc "/scale", scale_amount
```

### Send Color

```lua
osc "/color", r, g, b  # each 0-1
```

### Send Triggers

```lua
# On events
sample :bd_haus
osc "/kick", 1

sample :sn_dub
osc "/snare", 1
```

### Send Continuous Parameters

```lua
live_loop :params do
  osc "/lfo1", Math.sin(Time.now * 2)
  osc "/lfo2", Math.cos(Time.now * 3)
  sleep 0.033  # ~30 FPS
end
```

## Hydra Patterns

### React to Notes

```javascript
shape(() => Math.floor(osc.get('/note', 0, 60) / 12))
  .out()
```

### React to Triggers

```javascript
let kickFlash = 0

osc.on('/kick', () => {
  kickFlash = 1.0
})

setInterval(() => { kickFlash *= 0.9 }, 30)

src(o0)
  .blend(solid(1, 1, 1), () => kickFlash * 0.5)
  .out()
```

### Use Color Data

```javascript
gradient(0)
  .color(
    () => osc.get('/color', 0),
    () => osc.get('/color', 1),
    () => osc.get('/color', 2)
  )
  .out()
```

### Smooth Values

```javascript
osc4(60, 0.1)
  .rotate(() => osc.smooth('/lfo1', 0, 0.95) * 6.28)
  .out()
```

## Workflows

### Live Performance

```
Tau5 → OSC → Bridge → Hydra
              ↓
         (Projector)
```

### Recording for Video

```
Tau5 → OSC → Bridge → Log to JSON → Blender → Render
```

### Collaborative Session

```
Tau5 (Musician 1) ────┐
                       ├→ OSC → Bridge → [Hydra VJ 1]
Tau5 (Musician 2) ────┘                → [Hydra VJ 2]
                                        → [Recording]
```

## Troubleshooting

### Bridge won't start

- Check Node.js installed: `node --version`
- Check port 57121 is free: `lsof -i :57121`
- Install dependencies: `npm install`

### Hydra won't connect

- Check bridge is running
- Check browser console (F12) for errors
- Verify WebSocket URL: `ws://localhost:8080`

### No visuals updating

- Check OSC messages being sent (bridge logs them)
- Check OSC paths match exactly
- Use `osc.print()` to see current values

### Values are jittery

- Use `osc.smooth()` function
- Increase smoothing: `osc.smooth('/lfo1', 0, 0.98)`
- Send at lower rate (30 FPS instead of 60)

## Tips

1. **Start simple**: One OSC path, one visual parameter
2. **Use namespaces**: `/player1/melody/note` vs `/player2/bass/note`
3. **Normalize values**: Send 0-1 range when possible
4. **Debug with print**: `osc.setDebug(true)` in Hydra
5. **Save your work**: Tau5 has version control, save Hydra code too!

## Next Steps

- See [tau5/examples/](../examples/) for complete compositions
- Read [tau5/README.md](../README.md) for detailed integration guide
- Explore [hydra/README.md](../../hydra/README.md) for Hydra API reference
- Check [blender-addon/README.md](../../blender-addon/README.md) for recording to video

## Resources

- [Tau5 GitHub](https://github.com/samaaron/tau5)
- [Hydra Documentation](https://hydra.ojack.xyz/docs/)
- [OSC Specification](http://opensoundcontrol.org/)

Happy live coding! 🎵✨🎨
