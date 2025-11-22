# Tau5 Integration with OSC Machine

Integration guide for using [Tau5](https://github.com/samaaron/tau5) (Sonic Pi v5) with OSC Machine.

## About Tau5

**Tau5** is Sam Aaron's next-generation live coding environment - the future of Sonic Pi. Built on Elixir/Erlang (BEAM VM), it features:

- **Dual Audio Stacks**: SuperCollider + WebAudio
- **Built-in Visuals**: Hydra and p5.js integration
- **Collaboration**: Co-located, distributed, and asynchronous jamming
- **OSC/MIDI Support**: Native I/O for controllers and communication
- **Web-based**: Browser-based GUI using Phoenix LiveView
- **AI Integration**: MCP server for LLM/AI agents

**Learn more:**
- [GitHub Repository](https://github.com/samaaron/tau5)
- [Announcement](https://www.patreon.com/posts/announcing-sonic-112605951)
- [What is Tau5?](https://www.patreon.com/posts/what-is-tau5-136095977)

## Why Tau5 + OSC Machine?

Tau5 already has Hydra built-in, but OSC Machine adds:

1. **External Hydra Control**: Use standalone Hydra instances in addition to tau5's built-in visuals
2. **Blender Integration**: Record tau5 sessions and create high-quality rendered videos
3. **Multi-Output**: Send to multiple visualization targets simultaneously
4. **Archival**: Save performances as OSC scores for later use
5. **Cross-Platform**: Use tau5's audio with any OSC-compatible visualizer

## Integration Approaches

### Approach 1: Recording Tau5 Sessions (Blender)

Record tau5 performances to create rendered videos:

```
Tau5 → OSC → OSC Machine Bridge → Record to JSON → Blender
```

**Use case**: Post-production, music videos, archival

### Approach 2: Live Visuals (External Hydra)

Use tau5's audio with external Hydra instances:

```
Tau5 → OSC → OSC Machine Bridge → WebSocket → Hydra (external)
```

**Use case**: Multiple displays, custom Hydra setups, visual collaborations

### Approach 3: Hybrid (Built-in + External)

Use both tau5's internal Hydra AND external visuals:

```
Tau5 → Built-in Hydra (display 1)
     → OSC → External Hydra (display 2)
     → OSC → Blender (recording)
```

**Use case**: Live performance with multiple screens + archival

## Current Status

> **Note**: Tau5 is currently in active development. This integration is prepared for when tau5 reaches a stable release.

**What works now:**
- Conceptual framework and examples
- Documentation and workflow guidance
- Preparation for tau5's public release

**What will work when tau5 is released:**
- Direct OSC output from tau5 to OSC Machine
- Recording tau5 sessions with OSCRecorder patterns
- Integration with tau5's native Hydra support
- Multi-client collaborative visuals

## Installation (When Available)

### Prerequisites

**Tau5:**
- Follow installation instructions at [github.com/samaaron/tau5](https://github.com/samaaron/tau5)
- Tau5 runs on Elixir/Erlang (installation will be streamlined)

**OSC Machine:**
- Already installed if you're reading this!

### Setup

1. **Install tau5** (when available)
2. **Start OSC Machine bridge** (for external Hydra):
   ```bash
   cd osc-machine/hydra/bridge
   npm start
   ```
3. **Open external Hydra** (optional):
   - Go to [hydra.ojack.xyz](https://hydra.ojack.xyz/)
   - Load OSC Machine library
   - Connect to bridge

## Usage Examples

### Example 1: Basic OSC Output from Tau5

**Tau5 code** (conceptual - actual syntax may differ):

```lua
-- Tau5Lang example
use_osc "localhost", 57121

live_loop :visual_sync do
  note = choose([60, 64, 67, 72])
  play note

  -- Send OSC for visuals
  osc "/note", note
  osc "/velocity", rrand(0.5, 1.0)
  osc "/color", rrand(0, 1), rrand(0, 1), rrand(0, 1)

  sleep 0.25
end
```

**External Hydra** (receiving via OSC Machine bridge):

```javascript
osc = new OSCMachine()
osc.connect()

shape(() => Math.floor(osc.get('/note', 0, 60) / 12))
  .color(
    () => osc.get('/color', 0),
    () => osc.get('/color', 1),
    () => osc.get('/color', 2)
  )
  .out()
```

### Example 2: Recording a Tau5 Session

**Workflow:**

1. **In Tau5**, enable OSC recording mode (syntax TBD)
2. **OSC Machine bridge** receives and logs messages
3. **After performance**, save to JSON
4. **In Blender**, import and animate

**Conceptual tau5 code:**

```lua
-- Enable recording
use_osc_record "~/tau5_session.osc"

live_loop :melody do
  notes = scale(:e, :minor)
  note = notes.tick
  play note, release: 0.5

  osc "/melody/note", note
  osc "/melody/amp", rrand(0.5, 1.0)

  sleep 0.25
end

live_loop :bass do
  play :e2, release: 1
  osc "/bass/trigger", 1
  sleep 1
end

-- Stop and save recording when done
```

### Example 3: Collaborative Visuals

**Scenario**: Multi-user visual collaboration

```
Tau5 (Musician) → OSC → Bridge → [Hydra Instance 1 (VJ 1)]
                                → [Hydra Instance 2 (VJ 2)]
                                → [Blender (Recording)]
```

Each visual artist can independently interpret the same OSC stream!

## Integration Patterns

### Pattern 1: Temporal Recursion with Visuals

Tau5 excels at temporal recursion (like Sonic Pi). Map recursive structures to visual recursion:

```lua
-- Tau5: Recursive melody
define :recursive_melody do |depth, note|
  if depth > 0
    play note
    osc "/recursion/depth", depth
    osc "/recursion/note", note

    sleep 0.125
    recursive_melody(depth - 1, note + 2)
  end
end

live_loop :fractal do
  recursive_melody(4, 60)
  sleep 2
end
```

```javascript
// Hydra: Visual recursion
src(o0)
  .scale(() => 1 + osc.get('/recursion/depth', 0, 0) * 0.05)
  .rotate(() => osc.get('/recursion/note', 0, 60) / 60 * 6.28)
  .blend(src(o0), 0.9)
  .out()
```

### Pattern 2: Synchronized Live Loops

```lua
-- Multiple live loops, multiple visual channels
live_loop :drums do
  sample :bd_haus
  osc "/drums/kick", 1
  sleep 1
end

live_loop :hats do
  sample :drum_cymbal_closed
  osc "/drums/hat", 1
  sleep 0.25
end

live_loop :melody do
  play scale(:e, :minor).tick
  osc "/melody/note", look
  sleep 0.5
end
```

### Pattern 3: AI-Assisted Visual Generation

Since tau5 has MCP server integration for AI:

```lua
-- Tau5 with AI generating visual parameters
ai_params = ai_generate("create dreamy visual parameters")

live_loop :ai_visuals do
  play 60

  -- Send AI-generated params to visuals
  osc "/ai/hue", ai_params.hue
  osc "/ai/intensity", ai_params.intensity
  osc "/ai/complexity", ai_params.complexity

  sleep 1
end
```

## Workflow Guides

### For Live Performances

1. **Setup**:
   - Start tau5
   - Start OSC Machine bridge
   - Open external Hydra instance(s)
   - Test OSC connection

2. **Performance**:
   - Code music in tau5
   - Send OSC to visuals
   - Visuals react in real-time

3. **Post-Performance**:
   - Save tau5 code (versioned in tau5)
   - Export OSC recording if enabled
   - Render video from recording (optional)

### For Music Video Creation

1. **Compose** in tau5 with OSC output enabled
2. **Record** OSC messages to JSON
3. **Import** to Blender
4. **Refine** visual mappings
5. **Render** high-quality video

### For Collaborative Sessions

**Distributed Jamming:**
- Tau5 supports distributed collaboration
- Each participant can run their own Hydra instance
- All connected to the same OSC stream
- Create synchronized global visual experience

## Technical Details

### OSC Ports

- **Tau5 OSC Output**: Configurable (suggest 57121 for OSC Machine bridge)
- **OSC Machine Bridge**: 57121 (default)
- **WebSocket**: 8080 (for Hydra connection)

### Message Format

Recommended OSC paths for tau5 integration:

```
/tau5/sync/beat        - Beat number
/tau5/sync/bar         - Bar number
/tau5/sync/bpm         - Current BPM

/tau5/audio/note       - MIDI note
/tau5/audio/velocity   - Velocity (0-1)
/tau5/audio/duration   - Note duration

/tau5/sample/<name>    - Sample trigger
/tau5/fx/<name>        - Effect parameter

/tau5/user/*           - User-defined paths
```

### Latency Considerations

- **Tau5 → OSC**: ~1-5ms
- **OSC → Bridge**: <1ms
- **Bridge → Hydra**: 1-3ms
- **Total**: 2-10ms (imperceptible for visuals)

## Future Possibilities

### When Tau5 Reaches Stable Release

- **Native Integration**: Direct tau5 → OSC Machine plugin
- **Shared Transport**: Sync tau5's clock with Blender timeline
- **Bidirectional**: Blender → OSC → Tau5 (visual params affect audio)
- **Templates**: Pre-built tau5 + OSC Machine project templates

### Advanced Features

- **Multi-User Visual Coding**: Collaborative Hydra sessions
- **AI Visual Generation**: Use tau5's AI to generate visual code
- **Cross-Platform Sync**: Tau5 on mobile → visuals on desktop
- **Physical Computing**: Tau5 → OSC → projection mapping systems

## Comparison: Tau5 vs SuperCollider

|Feature|SuperCollider + OSC Machine|Tau5 + OSC Machine|
|-------|---------------------------|------------------|
|Audio Engine|SuperCollider only|SuperCollider + WebAudio|
|Built-in Visuals|None|Hydra + p5.js|
|Live Coding|Via sclang|Tau5Lang (Lua-based)|
|Collaboration|Manual setup|Built-in (3 modes)|
|Web Interface|No|Yes (Phoenix LiveView)|
|OSC Support|Full|Full + native integration|
|Best For|Power users, custom setups|Live performers, collaboration|

**Both work with OSC Machine!** Choose based on your workflow.

## Resources

### Tau5 Resources
- [Tau5 GitHub](https://github.com/samaaron/tau5)
- [Sam Aaron's Patreon](https://www.patreon.com/samaaron) (tau5 updates)
- [CDM Article: Tau5 Announcement](https://cdm.link/tau5-hub-for-live-coding/)

### Temporal Recursion
- [Temporal Recursion in SuperCollider](https://gist.github.com/thormagnusson/89b6507d3562a71f432e)
- [The Many Faces of Temporal Recursion](http://extempore.moso.com.au/temporal_recursion.html)

### OSC Machine Components
- [SuperCollider Integration](../supercollider/README.md)
- [Hydra Integration](../hydra/README.md)
- [Blender Integration](../blender-addon/README.md)

## Contributing

As tau5 develops, this integration will evolve. Contributions welcome:

1. Test with tau5 development builds
2. Create example compositions
3. Document workflows
4. Share visual techniques

## License

This integration documentation is MIT licensed, same as OSC Machine.

Tau5 has its own license - check the [tau5 repository](https://github.com/samaaron/tau5) for details.

---

**Ready to bridge the gap between tau5 and visuals!** 🎵✨🎨

Once tau5 reaches stable release, this integration will provide seamless
audiovisual live coding for performances, collaborations, and creative exploration.
