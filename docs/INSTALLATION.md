# Installation Guide

Complete installation instructions for OSC Machine.

## Prerequisites

### SuperCollider
- **Version**: 3.11 or later (3.9+ should work)
- **Download**: https://supercollider.github.io/downloads

### Blender
- **Version**: 3.0 or later (2.9+ may work)
- **Download**: https://www.blender.org/download/

## SuperCollider Setup

### Step 1: Locate Your Extensions Folder

Open SuperCollider and run:

```supercollider
Platform.userExtensionDir;
```

This will print your extensions directory path.

### Step 2: Install OSCRecorder Class

**Option A: Copy File (Easiest)**

Copy `supercollider/classes/OSCRecorder.sc` to your Extensions folder:

```bash
# macOS
cp supercollider/classes/OSCRecorder.sc ~/Library/Application\ Support/SuperCollider/Extensions/

# Linux
cp supercollider/classes/OSCRecorder.sc ~/.local/share/SuperCollider/Extensions/

# Windows (in Command Prompt)
copy supercollider\classes\OSCRecorder.sc %LOCALAPPDATA%\SuperCollider\Extensions\
```

**Option B: Add Include Path**

Add this to your SuperCollider startup file (`startup.scd`):

```supercollider
LanguageConfig.addIncludePath("/full/path/to/osc-machine/supercollider");
```

### Step 3: Recompile Class Library

In SuperCollider:
- **Language → Recompile Class Library**
- Or press: `Cmd+Shift+L` (macOS) / `Ctrl+Shift+L` (Windows/Linux)

### Step 4: Verify Installation

```supercollider
// Should create instance without errors
r = OSCRecorder.new;
r.postln;  // Should print: OSCRecorder instance
```

If you see errors, check:
1. File was copied to correct location
2. Class library was recompiled
3. No syntax errors in the file

## Blender Setup

### Step 1: Install the Addon

**Method 1: Via Blender UI (Recommended)**

1. Open Blender
2. **Edit → Preferences** (or `Cmd+,` / `Ctrl+,`)
3. Go to **Add-ons** tab
4. Click **Install...**
5. Navigate to `blender-addon/__init__.py`
6. Click **Install Add-on**
7. Search for "OSC" in the add-ons list
8. **Check the box** next to "Animation: OSC Machine"

**Method 2: Manual Installation**

1. Find your Blender addons folder:

   **macOS:**
   ```
   ~/Library/Application Support/Blender/[VERSION]/scripts/addons/
   ```

   **Linux:**
   ```
   ~/.config/blender/[VERSION]/scripts/addons/
   ```

   **Windows:**
   ```
   %APPDATA%\Blender Foundation\Blender\[VERSION]\scripts\addons\
   ```

2. Create folder: `osc_machine`
3. Copy `__init__.py` into it
4. Restart Blender
5. Enable in Preferences → Add-ons

### Step 2: Verify Installation

1. Open **3D Viewport**
2. Press `N` to show sidebar
3. Look for **OSC Machine** tab

If you don't see it:
1. Make sure addon is enabled in Preferences
2. Try restarting Blender
3. Check Blender console for errors (Window → Toggle System Console)

### Step 3: Test with Example File

We'll create a test file to make sure everything works:

**In SuperCollider:**

```supercollider
(
// Simple test score
r = OSCRecorder.new;
r.start;

10.do { |i|
    r.send('/test/position', [i * 0.5, i * 0.3, i * 0.2]);
    0.1.wait;
};

r.stop;
r.save("~/osc_test.json");
"Test file created!".postln;
)
```

**In Blender:**

1. Create a cube (Shift+A → Mesh → Cube)
2. Open OSC Machine panel (press N, select OSC Machine tab)
3. Click "Load OSC Score"
4. Select `osc_test.json`
5. Click "+" to add mapping
6. Set:
   - OSC Path: `/test/position`
   - Argument Index: `0`
   - Target: Cube
   - Target Type: Object Location
   - Axis: X
7. Click "Generate Keyframes"
8. Press spacebar to play!

You should see the cube move along the X axis!

## Troubleshooting

### SuperCollider Issues

**ERROR: Class not defined**
- File not in Extensions folder
- Class library not recompiled
- Check file name is exactly `OSCRecorder.sc`

**ERROR: syntax error**
- File may be corrupted
- Re-download or copy again
- Check file encoding (should be UTF-8)

**Messages not recorded**
- Did you call `r.start;`?
- Check `r.isRecording` returns `true`
- Try `r.printMessages;` to see what was recorded

**File not created**
- Did you call `r.stop;` before `r.save(...)`?
- Check file path with `.standardizePath`
- Verify write permissions on target directory

### Blender Issues

**Addon not appearing**
- Check Blender version (3.0+)
- Make sure it's enabled in Preferences
- Restart Blender
- Check system console for Python errors

**Can't load JSON file**
- Verify file exists and is valid JSON
- Check file permissions
- Try opening file in text editor to verify format

**No keyframes generated**
- OSC path must match exactly (case-sensitive!)
- Argument index must be valid (0 = first argument)
- Target object must be selected
- Mapping must be enabled (checkmark)

**Wrong animation timing**
- Adjust FPS setting (default: 24)
- Try different Time Scale values
- Check Start Frame setting

### Getting Help

If you're still having issues:

1. **Check the examples** - Run the provided example files
2. **Read the documentation** - See README files in each folder
3. **Check the console** - Look for error messages
4. **Open an issue** - Report bugs on GitHub

## Next Steps

Once installation is complete:

1. **Try the examples**: Run `supercollider/examples/simple_composition.scd`
2. **Read the docs**: Check out the detailed READMEs
3. **Create something!**: Start experimenting with your own compositions

## Quick Reference

### SuperCollider Workflow
```supercollider
r = OSCRecorder.new;
r.start;
// ... create your composition ...
r.stop;
r.save("~/my_score.json");
```

### Blender Workflow
1. Load OSC Score
2. Add mappings
3. Generate keyframes
4. Play/render!

## Upgrading

### SuperCollider
Just replace `OSCRecorder.sc` with the new version and recompile.

### Blender
1. Uninstall old version (Preferences → Add-ons → Remove)
2. Install new version using steps above
3. Restart Blender

## System Requirements

**SuperCollider:**
- **OS**: macOS 10.13+, Windows 10+, Linux (various)
- **RAM**: 512MB minimum
- **Disk**: 50MB for application + space for recordings

**Blender:**
- **OS**: macOS 10.13+, Windows 10+, Linux (various)
- **RAM**: 2GB minimum (4GB+ recommended)
- **Disk**: 500MB for application
- **GPU**: OpenGL 3.3+ compatible

**Storage for Scores:**
- JSON files are small (1000 messages ≈ 50KB)
- 1 hour of 60Hz data ≈ 10MB

## Optional: Advanced Setup

### SuperCollider: Custom Class Paths

For advanced users, you can keep the repo in a custom location:

```supercollider
// In your startup.scd
(
var oscMachinePath = "/path/to/osc-machine/supercollider";
LanguageConfig.addIncludePath(oscMachinePath);
LanguageConfig.store;  // Save permanently
)
```

### Blender: Development Mode

For addon development:

1. Create symbolic link to repo folder
2. Enable Developer Extras in Preferences
3. Reload scripts with F3 → "Reload Scripts"

---

**Happy creating! 🎵✨🎬**

For more help, see:
- [Main README](../README.md)
- [SuperCollider README](../supercollider/README.md)
- [Blender README](../blender-addon/README.md)
