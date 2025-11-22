# Blender OSC Machine Addon

Import OSC scores from SuperCollider and map them to Blender animations.

## Installation

### Method 1: Install from File (Recommended)

1. Open Blender
2. Go to **Edit → Preferences**
3. Select the **Add-ons** tab
4. Click **Install...**
5. Navigate to this folder and select `__init__.py`
6. Enable the addon by checking the checkbox next to "Animation: OSC Machine"

### Method 2: Manual Installation

Copy `__init__.py` to your Blender addons folder:

**macOS:**
```bash
~/Library/Application Support/Blender/3.6/scripts/addons/osc_machine/
```

**Linux:**
```bash
~/.config/blender/3.6/scripts/addons/osc_machine/
```

**Windows:**
```
%APPDATA%\Blender Foundation\Blender\3.6\scripts\addons\osc_machine\
```

Then restart Blender and enable it in Preferences.

### Verify Installation

1. Open the 3D Viewport
2. Press `N` to show the sidebar
3. Look for the **OSC Machine** tab

## Quick Start

### 1. Load an OSC Score

1. Click **Load OSC Score** in the OSC Machine panel
2. Select your JSON file (created with SuperCollider's OSCRecorder)
3. The addon will display the number of messages and duration

### 2. Create Your First Mapping

1. Select an object in your scene (or create one)
2. In the **Mappings** panel, click the **+** button
3. Configure the mapping:
   - **OSC Path**: e.g., `/position` (the OSC message path to read)
   - **Argument Index**: Which argument from the message to use (0 = first)
   - **Target Object**: The object to animate (auto-filled with selected object)
   - **Target Type**: What property to animate (Location, Rotation, Scale, etc.)
   - **Axis**: Which component (X, Y, or Z)

### 3. Generate Keyframes

1. Click **Generate Keyframes**
2. Press Play in the timeline to see your animation!

## Complete Example

Let's create a simple bouncing cube controlled by MIDI notes:

### In SuperCollider:
```supercollider
(
r = OSCRecorder.new;
r.start;

Pbind(
    \midinote, Pseq([60, 64, 67, 72], 4),
    \dur, 0.25,
    \callback, Pfunc({ |e|
        var note = e[\midinote];
        // Map pitch to height (0 to 5)
        var height = (note - 60) / 12 * 5;
        r.send('/cube/height', [height]);
    })
).play;

SystemClock.sched(4, {
    r.stop;
    r.save("~/cube_bounce.json");
});
)
```

### In Blender:

1. **Create a cube** (Shift+A → Mesh → Cube)
2. **Load the score**: OSC Machine panel → Load OSC Score → select `cube_bounce.json`
3. **Add mapping**:
   - OSC Path: `/cube/height`
   - Argument Index: `0`
   - Target Object: Cube
   - Target Type: Object Location
   - Axis: Z
4. **Generate Keyframes**
5. **Press play!**

## UI Overview

### Main Panel

- **Load OSC Score**: Import a JSON score file
- **Messages**: Number of OSC messages loaded
- **Duration**: Length of the score in seconds
- **FPS**: Frames per second for animation (default: 24)
- **Time Scale**: Speed multiplier (1.0 = real-time, 2.0 = double speed, 0.5 = half speed)
- **Start Frame**: Which frame to start the animation at

### Mappings Panel

- **List**: Shows all mappings (green checkmark = enabled)
- **+/-**: Add/remove mappings
- **Mapping Details**:
  - **Enabled**: Toggle this mapping on/off
  - **OSC Path**: The OSC message path to listen for
  - **Argument Index**: Which argument to use (0-based)
  - **Target Type**: What to animate
  - **Target Object**: Which object to animate
  - **Axis/Component**: X, Y, or Z
  - **Scale**: Multiply values by this factor
  - **Offset**: Add this to values after scaling

- **Generate Keyframes**: Create animation from mappings
- **Clear Keyframes**: Remove animation data from all mapped objects

## Mapping Strategies

### Mapping Types

#### Object Location
Map to X, Y, or Z position.

**Example:** Note pitch to vertical position
```
OSC Path: /note
Argument Index: 0
Target Type: Object Location
Axis: Z
Scale: 0.1
Offset: 0
```

#### Object Rotation
Map to X, Y, or Z rotation (Euler angles in radians).

**Example:** LFO to spinning
```
OSC Path: /lfo
Argument Index: 0
Target Type: Object Rotation
Axis: Z
Scale: 6.28  (2π for full rotation from 0-1)
Offset: 0
```

#### Object Scale
Map to X, Y, or Z scale.

**Example:** Velocity to size
```
OSC Path: /velocity
Argument Index: 0
Target Type: Object Scale
Axis: X (or Y, Z)
Scale: 0.01
Offset: 1.0  (so 0 velocity = scale of 1.0)
```

#### Custom Property
Map to a custom property on the object.

**Setup:**
1. Add a custom property to your object (Object Properties → Custom Properties → New)
2. Name it (e.g., `my_value`)
3. Map to it:
   ```
   Target Type: Custom Property
   Property Name: my_value
   ```

**Use Cases:**
- Drive shader nodes via drivers
- Control modifiers
- Custom animation rigs

### Multi-Argument Messages

If your OSC message has multiple arguments:

```supercollider
r.send('/position', [x, y, z]);  // 3 arguments
```

Create three separate mappings:

```
Mapping 1: Argument Index: 0 → X location
Mapping 2: Argument Index: 1 → Y location
Mapping 3: Argument Index: 2 → Z location
```

### Value Scaling

Use **Scale** and **Offset** to transform values:

```
final_value = (osc_value * scale) + offset
```

**Examples:**

| OSC Range | Blender Range | Scale | Offset |
|-----------|---------------|-------|--------|
| 0 to 1    | 0 to 10       | 10    | 0      |
| 0 to 1    | -5 to 5       | 10    | -5     |
| 0 to 127  | 0 to 1        | 0.0078| 0      |
| 60 to 72  | 0 to 2        | 0.166 | -10    |

## Advanced Usage

### Mapping to Materials

You can map OSC values to shader parameters using custom properties and drivers.

**Setup:**

1. **Add custom property to object**:
   - Select object
   - Object Properties → Custom Properties → New
   - Name: `color_value`

2. **Map OSC to custom property**:
   - Target Type: Custom Property
   - Property Name: `color_value`

3. **Drive shader with custom property**:
   - Open Shader Editor
   - Add a ColorRamp or Value node
   - Right-click on the Value → Add Driver
   - Set driver expression: `var` (to use the property directly)
   - Set variable to: `obj["color_value"]`

Now OSC values will control your shader!

### Multiple Objects

Create different mappings for different objects:

**Example: Three cubes at different heights**

```supercollider
r.send('/cube1/height', [h1]);
r.send('/cube2/height', [h2]);
r.send('/cube3/height', [h3]);
```

**Blender Mappings:**
- Mapping 1: `/cube1/height` → Cube.001 Z location
- Mapping 2: `/cube2/height` → Cube.002 Z location
- Mapping 3: `/cube3/height` → Cube.003 Z location

### Camera Animation

Map OSC to camera position/rotation for dynamic camera moves:

```supercollider
r.send('/camera/position', [x, y, z]);
r.send('/camera/target', [tx, ty, tz]);
```

### Instancing Animations

Use custom properties on instancer objects to create variations:

1. Create instancer with many instances
2. Add custom property to instancer
3. Map OSC to custom property
4. Use the property in instance shader/geometry nodes

### Using Geometry Nodes

Custom properties can drive Geometry Nodes parameters:

1. Add custom property to object
2. Map OSC to it
3. In Geometry Nodes, use the property as input
4. Create procedural animations based on OSC data!

## Tips and Tricks

### Smooth Animations

- SuperCollider: Send messages at 30-60 Hz for smooth motion
- Blender: Use curve interpolation (Graph Editor → Key → Interpolation Mode)

### Debugging

1. **Check loaded messages**: The addon shows message count after loading
2. **Verify OSC paths**: Make sure paths match exactly (case-sensitive!)
3. **Check argument indices**: Remember they're 0-based (first arg = 0)
4. **Test with simple values**: Start with a simple mapping before complex ones

### Performance

- Each mapping creates one keyframe per matching OSC message
- 1000 messages with 10 mappings = 10,000 keyframes (usually fine)
- For very large scores (100k+ messages), consider:
  - Filtering messages in SuperCollider
  - Using fewer mappings
  - Mapping to custom properties and using drivers

### Workflow Tips

1. **Start simple**: Map one thing at a time
2. **Use the timeline**: Scrub through to see what your mappings do
3. **Iterate**: Generate keyframes, review, adjust scale/offset, regenerate
4. **Save versions**: Save different .blend files while experimenting
5. **Document**: Use mapping names/notes to remember what each does

## Example Workflows

### Music Visualization

**Goal:** Visualize bass, melody, and drums separately

**SuperCollider:**
```supercollider
r.send('/bass/note', [note]);
r.send('/melody/note', [note]);
r.send('/drums/hit', [velocity]);
```

**Blender:**
- Create sphere for bass → map `/bass/note` to Z scale
- Create cubes for melody → map `/melody/note` to Y position
- Create planes for drums → map `/drums/hit` to emission strength (via custom property)

### Generative Patterns

**Goal:** Create evolving geometric patterns

**SuperCollider:**
```supercollider
// Send 8 LFO values
8.do { |i|
    r.send('/lfo/' ++ i, [sin(time * (i+1) * 0.5)]);
};
```

**Blender:**
- Create array of 8 objects
- Map each `/lfo/N` to different properties (rotation, scale, position)
- Add lighting that responds to LFO values

### Particle Systems

**Goal:** Emit particles based on sound events

**SuperCollider:**
```supercollider
r.send('/particle/emit', [1]);  // On note
r.send('/particle/velocity', [vel]);
```

**Blender:**
- Map `/particle/emit` to custom property
- Drive particle system birth rate with property
- Map `/particle/velocity` to another property for particle velocity

## Troubleshooting

### No Keyframes Created

**Symptoms:** "Created 0 keyframes" message

**Solutions:**
1. Check OSC path spelling (exact match required)
2. Verify target object is selected
3. Check argument index (must be < number of arguments)
4. Make sure mapping is enabled (checkmark)

### Wrong Animation Timing

**Solutions:**
1. Adjust **FPS** to match your intended frame rate
2. Use **Time Scale** to speed up/slow down
3. Check **Start Frame** setting

### Animation Looks Choppy

**Solutions:**
1. Send more OSC messages from SuperCollider (higher rate)
2. Change interpolation mode in Graph Editor (Key → Interpolation Mode → Bezier)
3. Apply smoothing (Graph Editor → Key → Smooth Keys)

### Values Out of Range

**Solutions:**
1. Adjust **Scale** factor (make smaller or larger)
2. Adjust **Offset** to shift range
3. Check OSC values in SuperCollider (use `.postln`)

## JSON Format Reference

The addon expects JSON files in this format:

```json
{
  "metadata": {
    "version": "1.0",
    "duration": 10.5,
    "messageCount": 120
  },
  "messages": [
    {
      "timestamp": 0.0,
      "path": "/my/path",
      "args": [1.0, 2.0, 3.0]
    }
  ]
}
```

- `timestamp`: Time in seconds from start
- `path`: OSC path as string
- `args`: Array of numbers (int or float)

## Limitations

- **Material nodes**: Can't map directly (use custom properties + drivers)
- **Modifiers**: Can't map directly (use custom properties + drivers)
- **Bone animations**: Not yet supported (coming soon!)
- **String arguments**: Only numeric arguments are supported

## Roadmap

Planned features:
- [ ] Bone/armature support
- [ ] Direct material node mapping
- [ ] OSC path filtering/wildcards
- [ ] Value smoothing options
- [ ] Export mappings as presets
- [ ] Live OSC input (real-time)

## See Also

- [Main README](../README.md) - Project overview
- [SuperCollider README](../supercollider/README.md) - Recording OSC scores
- [Blender Geometry Nodes](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/index.html)
- [Blender Python API](https://docs.blender.org/api/current/)

## Support

For issues or questions, please open an issue on GitHub.

Happy animating! 🎨✨
