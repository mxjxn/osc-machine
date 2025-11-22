# SuperCollider OSC Recorder

Record OSC messages with timestamps for import into Blender or other visualization tools.

## Installation

### Option 1: Direct Copy (Recommended)

Copy `classes/OSCRecorder.sc` to your SuperCollider Extensions directory:

**macOS:**
```bash
cp classes/OSCRecorder.sc ~/Library/Application\ Support/SuperCollider/Extensions/
```

**Linux:**
```bash
cp classes/OSCRecorder.sc ~/.local/share/SuperCollider/Extensions/
```

**Windows:**
```bash
copy classes\OSCRecorder.sc %LOCALAPPDATA%\SuperCollider\Extensions\
```

### Option 2: Add Include Path

Add this repository to your SuperCollider include paths:

```supercollider
// In your startup.scd
LanguageConfig.addIncludePath("/path/to/osc-machine/supercollider");
```

### Verify Installation

After copying, recompile the class library:
- **Language → Recompile Class Library** (Cmd+Shift+L / Ctrl+Shift+L)

Test it:
```supercollider
OSCRecorder.new; // Should create an instance without errors
```

## Basic Usage

### Simple Recording

```supercollider
(
// Create recorder
r = OSCRecorder.new;

// Start recording
r.start;

// Send some messages
r.send('/test', [1, 2, 3]);
r.send('/note', [60, 100]);
r.send('/position', [0.5, 1.0, 0.0]);

// Stop recording
r.stop;

// Save to file
r.save("~/my_score.json");
)
```

### Recording a Pattern

```supercollider
(
r = OSCRecorder.new;
r.start;

Pbind(
    \midinote, Pseq([60, 64, 67, 72], 4),
    \dur, 0.25,
    \amp, Pwhite(0.5, 1.0),
    \callback, Pfunc({ |event|
        // Send note data
        r.send('/note', [
            event[\midinote],
            event[\amp] * 127
        ]);

        // Send position based on pitch
        r.send('/position', [
            (event[\midinote] - 60) / 12,  // X
            event[\amp],                     // Y
            0                                // Z
        ]);
    })
).play;

// Stop after 4 seconds
SystemClock.sched(4, {
    r.stop;
    r.save("~/pattern_score.json");
});
)
```

## API Reference

### Creating a Recorder

```supercollider
OSCRecorder.new(host, port)
```

- `host` - Target host (default: "127.0.0.1")
- `port` - Target port (default: 57120)

### Methods

#### `start()`
Start recording OSC messages.

```supercollider
r.start;
```

#### `stop()`
Stop recording.

```supercollider
r.stop;
```

#### `send(path, args)`
Send an OSC message and record it if recording is active.

```supercollider
r.send('/my/path', [arg1, arg2, arg3]);
```

- `path` - OSC path as string or symbol
- `args` - Array of arguments (numbers, strings, symbols)

#### `sendBundle(time, messages)`
Send and record an OSC bundle.

```supercollider
r.sendBundle(0, [
    ['/note', 60, 100],
    ['/velocity', 0.8]
]);
```

#### `save(path)`
Save recorded messages to JSON file.

```supercollider
r.save("~/Desktop/my_score.json");
```

#### `load(path)`
Load a previously saved score.

```supercollider
r.load("~/Desktop/my_score.json");
```

#### `playback(timeScale, onComplete)`
Play back loaded messages.

```supercollider
// Load and playback at 2x speed
r.load("~/score.json");
r.playback(2.0, { "Done!".postln; });
```

- `timeScale` - Speed multiplier (default: 1.0)
- `onComplete` - Function to call when playback finishes

#### `clear()`
Clear all recorded messages.

```supercollider
r.clear;
```

#### `printMessages()`
Print all recorded messages to the post window.

```supercollider
r.printMessages;
```

## Advanced Examples

### Recording Multiple Instruments

```supercollider
(
r = OSCRecorder.new;
r.start;

// Bass pattern
Pbind(
    \instrument, \bass,
    \midinote, Pseq([36, 36, 43, 41], inf),
    \dur, 1,
    \callback, Pfunc({ |e|
        r.send('/bass/note', [e[\midinote]]);
        r.send('/bass/amp', [e[\amp]]);
    })
).play;

// Melody pattern
Pbind(
    \instrument, \lead,
    \midinote, Pseq([60, 64, 67, 72], inf),
    \dur, 0.25,
    \callback, Pfunc({ |e|
        r.send('/lead/note', [e[\midinote]]);
        r.send('/lead/amp', [e[\amp]]);
    })
).play;

// Stop after 8 seconds
SystemClock.sched(8, {
    r.stop;
    r.save("~/multi_instrument.json");
});
)
```

### Recording Control Values

```supercollider
(
r = OSCRecorder.new;
r.start;

// Send continuous control data
t = Task({
    loop {
        var time = Main.elapsedTime;

        // Send various control signals
        r.send('/control/lfo1', [sin(time * 2)]);
        r.send('/control/lfo2', [cos(time * 3)]);
        r.send('/control/random', [1.0.rand]);

        0.05.wait; // 20Hz update rate
    }
}).play;

// Stop after 5 seconds
SystemClock.sched(5, {
    t.stop;
    r.stop;
    r.save("~/control_data.json");
});
)
```

### Recording With Effects Parameters

```supercollider
(
SynthDef(\effectsDemo, { |freq = 440, cutoff = 1000, res = 0.5|
    var sig = Saw.ar(freq);
    sig = RLPF.ar(sig, cutoff, res);
    Out.ar(0, sig ! 2 * 0.3);
}).add;

s.sync;

r = OSCRecorder.new;
r.start;

Pbind(
    \instrument, \effectsDemo,
    \midinote, Pseq([60, 64, 67, 72], 4),
    \dur, 0.5,
    \cutoff, Pwhite(200, 2000),
    \res, Pwhite(0.1, 0.9),
    \callback, Pfunc({ |e|
        // Record note and effect params
        r.send('/synth/note', [e[\midinote]]);
        r.send('/synth/cutoff', [e[\cutoff]]);
        r.send('/synth/resonance', [e[\res]]);

        // Map cutoff to position
        r.send('/position/y', [e[\cutoff] / 2000 * 5]);
    })
).play;

SystemClock.sched(8, {
    r.stop;
    r.save("~/effects_demo.json");
});
)
```

### Spatial Audio Recording

```supercollider
(
// Record spatial positions for 3D audio visualization
r = OSCRecorder.new;
r.start;

// Create notes moving in 3D space
Pbind(
    \midinote, Pwhite(48, 84),
    \dur, Pwhite(0.1, 0.5),
    \callback, Pfunc({ |e|
        var time = Main.elapsedTime;
        var note = e[\midinote];

        // Calculate 3D position
        var x = sin(time * 2 + (note / 10)) * 3;
        var y = cos(time * 1.5 + (note / 8)) * 3;
        var z = sin(time * 0.8 + (note / 12)) * 2;

        r.send('/spatial/note', [note]);
        r.send('/spatial/position', [x, y, z]);

        // Send color based on pitch
        r.send('/spatial/color', [
            note / 84,           // R
            1 - (note / 84),     // G
            0.5                  // B
        ]);
    })
).play;

SystemClock.sched(10, {
    r.stop;
    r.save("~/spatial_audio.json");
});
)
```

## Tips and Best Practices

### Message Organization

Use hierarchical OSC paths for organization:

```supercollider
// Good - organized by object/parameter
r.send('/cube/position/x', [value]);
r.send('/cube/position/y', [value]);
r.send('/cube/color/r', [value]);

// Also good - parameter arrays
r.send('/cube/position', [x, y, z]);
r.send('/cube/color', [r, g, b]);

// Less good - flat structure
r.send('/x', [value]);
r.send('/cubecolorred', [value]);
```

### Timing Precision

For sample-accurate timing, send messages from within the synth:

```supercollider
SynthDef(\preciseRecorder, {
    var trig = Impulse.kr(10);
    var value = SinOsc.kr(1);

    // Send OSC from within synth for precise timing
    SendReply.kr(trig, '/precise/value', value);
}).play;

// Record SendReply messages
OSCdef(\recorder, { |msg|
    r.send(msg[0], [msg[3]]);
}, '/precise/value');
```

### Performance

- Recording has minimal overhead (< 1% CPU typically)
- Large numbers of messages (100k+) will increase save time
- Consider recording at lower rates for continuous values (20-60 Hz is usually sufficient)

### File Management

```supercollider
// Use descriptive names with timestamps
r.save("~/scores/composition_2024-11-22_v1.json");

// Check messages before saving
r.printMessages;

// Verify file was created
File.exists("~/my_score.json".standardizePath);
```

## Troubleshooting

### Class Not Found

```
ERROR: Class not defined.
```

**Solution:** Make sure OSCRecorder.sc is in your Extensions folder and recompile the class library.

### No Messages Recorded

Check that you called `start()` before sending messages:

```supercollider
r.start;  // Don't forget this!
r.send('/test', [1, 2, 3]);
r.stop;
```

### JSON Parse Errors

Make sure you called `stop()` before `save()`:

```supercollider
r.start;
r.send('/test', [1]);
r.stop;   // Important!
r.save("~/test.json");
```

## Integration with Blender

See the main [README.md](../README.md) and [blender-addon/README.md](../blender-addon/README.md) for details on importing your scores into Blender.

### Recommended Practices

1. **Use meaningful OSC paths** that describe what they control
2. **Send 3D positions as [x, y, z] arrays** for easy mapping
3. **Normalize values to 0-1 range** when possible (scale in Blender)
4. **Record at consistent rates** for smooth animations (20-60 Hz)
5. **Include metadata** in your OSC paths (object names, parameter types)

## Examples

Check out the `examples/` directory for complete compositions:

- `simple_composition.scd` - Basic pattern with position/color mapping
- More examples coming soon!

## What's Next?

Once you've recorded your score:

1. Open Blender
2. Install the OSC Machine addon
3. Load your JSON file
4. Create mappings
5. Generate keyframes
6. Render your visualization!

See [../blender-addon/README.md](../blender-addon/README.md) for the next steps.
