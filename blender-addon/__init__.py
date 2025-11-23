"""
OSC Machine - Import OSC scores from SuperCollider and map to Blender animations

This addon allows you to:
1. Import OSC score files (JSON format)
2. Map OSC message paths to Blender object properties
3. Generate keyframe animations from OSC data
"""

bl_info = {
    "name": "OSC Machine",
    "author": "OSC Machine Project",
    "version": (1, 0, 0),
    "blender": (3, 0, 0),
    "location": "View3D > Sidebar > OSC Machine",
    "description": "Import OSC scores from SuperCollider and map to animations",
    "category": "Animation",
}

import bpy
import json
import os
from bpy.types import (
    Operator,
    Panel,
    PropertyGroup,
    UIList,
)
from bpy.props import (
    StringProperty,
    FloatProperty,
    IntProperty,
    BoolProperty,
    EnumProperty,
    CollectionProperty,
    PointerProperty,
)


# ============================================================================
# Property Groups
# ============================================================================

class OSC_PG_Message(PropertyGroup):
    """Single OSC message"""
    timestamp: FloatProperty(name="Time")
    path: StringProperty(name="Path")
    # Store args as string representation
    args_str: StringProperty(name="Arguments")


class OSC_PG_Mapping(PropertyGroup):
    """Mapping from OSC path to Blender property"""

    osc_path: StringProperty(
        name="OSC Path",
        description="OSC message path to map from (e.g., /note, /position)",
        default=""
    )

    arg_index: IntProperty(
        name="Argument Index",
        description="Which argument from the OSC message to use (0-based)",
        default=0,
        min=0
    )

    target_type: EnumProperty(
        name="Target Type",
        items=[
            ('OBJECT_LOCATION', "Object Location", "Map to object location"),
            ('OBJECT_ROTATION', "Object Rotation", "Map to object rotation"),
            ('OBJECT_SCALE', "Object Scale", "Map to object scale"),
            ('MATERIAL_VALUE', "Material Value", "Map to material node value"),
            ('CUSTOM_PROPERTY', "Custom Property", "Map to custom property"),
        ],
        default='OBJECT_LOCATION'
    )

    target_object: PointerProperty(
        name="Target Object",
        type=bpy.types.Object,
        description="Object to animate"
    )

    target_axis: EnumProperty(
        name="Axis/Component",
        items=[
            ('X', "X", "X component"),
            ('Y', "Y", "Y component"),
            ('Z', "Z", "Z component"),
            ('W', "W", "W component (for rotation)"),
        ],
        default='X'
    )

    target_property: StringProperty(
        name="Property Name",
        description="Name of the custom property or material node input",
        default=""
    )

    scale_factor: FloatProperty(
        name="Scale",
        description="Multiply OSC values by this factor",
        default=1.0
    )

    offset: FloatProperty(
        name="Offset",
        description="Add this offset to OSC values",
        default=0.0
    )

    enabled: BoolProperty(
        name="Enabled",
        description="Enable this mapping",
        default=True
    )


class OSC_PG_SceneSettings(PropertyGroup):
    """Scene-level settings for OSC Machine"""

    score_filepath: StringProperty(
        name="Score File",
        description="Path to OSC score JSON file",
        default="",
        subtype='FILE_PATH'
    )

    fps: FloatProperty(
        name="FPS",
        description="Frames per second for animation",
        default=24.0,
        min=1.0
    )

    time_scale: FloatProperty(
        name="Time Scale",
        description="Scale factor for time (1.0 = realtime)",
        default=1.0,
        min=0.01
    )

    start_frame: IntProperty(
        name="Start Frame",
        description="Frame to start animation at",
        default=1
    )

    # Store loaded messages
    messages: CollectionProperty(type=OSC_PG_Message)

    # Mappings
    mappings: CollectionProperty(type=OSC_PG_Mapping)

    active_mapping_index: IntProperty(name="Active Mapping", default=0)

    # Metadata
    score_duration: FloatProperty(name="Duration", default=0.0)
    score_message_count: IntProperty(name="Message Count", default=0)


# ============================================================================
# Operators
# ============================================================================

class OSC_OT_LoadScore(Operator):
    """Load an OSC score file"""
    bl_idname = "osc_machine.load_score"
    bl_label = "Load OSC Score"
    bl_options = {'REGISTER', 'UNDO'}

    filepath: StringProperty(subtype="FILE_PATH")
    filter_glob: StringProperty(default="*.json", options={'HIDDEN'})

    def execute(self, context):
        settings = context.scene.osc_machine

        if not os.path.exists(self.filepath):
            self.report({'ERROR'}, f"File not found: {self.filepath}")
            return {'CANCELLED'}

        try:
            with open(self.filepath, 'r') as f:
                data = json.load(f)

            # Clear existing messages
            settings.messages.clear()

            # Load metadata
            metadata = data.get('metadata', {})
            settings.score_duration = metadata.get('duration', 0.0)
            settings.score_message_count = metadata.get('messageCount', 0)
            settings.score_filepath = self.filepath

            # Load messages
            messages = data.get('messages', [])
            for msg_data in messages:
                msg = settings.messages.add()
                msg.timestamp = msg_data.get('timestamp', 0.0)
                msg.path = msg_data.get('path', '')
                msg.args_str = str(msg_data.get('args', []))

            self.report({'INFO'}, f"Loaded {len(messages)} messages from {os.path.basename(self.filepath)}")
            return {'FINISHED'}

        except Exception as e:
            self.report({'ERROR'}, f"Failed to load score: {str(e)}")
            return {'CANCELLED'}

    def invoke(self, context, event):
        context.window_manager.fileselect_add(self)
        return {'RUNNING_MODAL'}


class OSC_OT_AddMapping(Operator):
    """Add a new OSC to Blender property mapping"""
    bl_idname = "osc_machine.add_mapping"
    bl_label = "Add Mapping"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        settings = context.scene.osc_machine
        mapping = settings.mappings.add()
        mapping.osc_path = "/note"
        mapping.target_object = context.active_object
        settings.active_mapping_index = len(settings.mappings) - 1
        return {'FINISHED'}


class OSC_OT_RemoveMapping(Operator):
    """Remove the selected mapping"""
    bl_idname = "osc_machine.remove_mapping"
    bl_label = "Remove Mapping"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        settings = context.scene.osc_machine
        if settings.active_mapping_index < len(settings.mappings):
            settings.mappings.remove(settings.active_mapping_index)
            settings.active_mapping_index = max(0, settings.active_mapping_index - 1)
        return {'FINISHED'}


class OSC_OT_ApplyMappings(Operator):
    """Apply all enabled mappings to create keyframes"""
    bl_idname = "osc_machine.apply_mappings"
    bl_label = "Generate Keyframes"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        settings = context.scene.osc_machine

        if len(settings.messages) == 0:
            self.report({'WARNING'}, "No OSC score loaded")
            return {'CANCELLED'}

        if len(settings.mappings) == 0:
            self.report({'WARNING'}, "No mappings defined")
            return {'CANCELLED'}

        # Set scene FPS
        context.scene.render.fps = int(settings.fps)

        keyframes_created = 0

        # Process each mapping
        for mapping in settings.mappings:
            if not mapping.enabled:
                continue

            if not mapping.target_object:
                self.report({'WARNING'}, f"No target object for mapping: {mapping.osc_path}")
                continue

            # Filter messages by path
            relevant_messages = [
                (msg.timestamp, json.loads(msg.args_str.replace("'", '"')))
                for msg in settings.messages
                if msg.path == mapping.osc_path
            ]

            if not relevant_messages:
                continue

            # Create keyframes
            for timestamp, args in relevant_messages:
                if mapping.arg_index >= len(args):
                    continue

                value = float(args[mapping.arg_index])
                value = (value * mapping.scale_factor) + mapping.offset

                # Calculate frame number
                frame = settings.start_frame + int(timestamp * settings.fps / settings.time_scale)

                # Apply to target
                obj = mapping.target_object

                if mapping.target_type == 'OBJECT_LOCATION':
                    axis_idx = {'X': 0, 'Y': 1, 'Z': 2}[mapping.target_axis]
                    obj.location[axis_idx] = value
                    obj.keyframe_insert(data_path="location", index=axis_idx, frame=frame)
                    keyframes_created += 1

                elif mapping.target_type == 'OBJECT_ROTATION':
                    axis_idx = {'X': 0, 'Y': 1, 'Z': 2}[mapping.target_axis]
                    obj.rotation_euler[axis_idx] = value
                    obj.keyframe_insert(data_path="rotation_euler", index=axis_idx, frame=frame)
                    keyframes_created += 1

                elif mapping.target_type == 'OBJECT_SCALE':
                    axis_idx = {'X': 0, 'Y': 1, 'Z': 2}[mapping.target_axis]
                    obj.scale[axis_idx] = value
                    obj.keyframe_insert(data_path="scale", index=axis_idx, frame=frame)
                    keyframes_created += 1

                elif mapping.target_type == 'CUSTOM_PROPERTY':
                    if mapping.target_property:
                        obj[mapping.target_property] = value
                        obj.keyframe_insert(data_path=f'["{mapping.target_property}"]', frame=frame)
                        keyframes_created += 1

        # Set frame range
        if settings.score_duration > 0:
            context.scene.frame_end = settings.start_frame + int(
                settings.score_duration * settings.fps / settings.time_scale
            )

        self.report({'INFO'}, f"Created {keyframes_created} keyframes")
        return {'FINISHED'}


class OSC_OT_ClearKeyframes(Operator):
    """Clear keyframes from mapped objects"""
    bl_idname = "osc_machine.clear_keyframes"
    bl_label = "Clear Keyframes"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        settings = context.scene.osc_machine

        cleared = 0
        for mapping in settings.mappings:
            if mapping.target_object and mapping.target_object.animation_data:
                mapping.target_object.animation_data_clear()
                cleared += 1

        self.report({'INFO'}, f"Cleared animation data from {cleared} objects")
        return {'FINISHED'}


# ============================================================================
# UI
# ============================================================================

class OSC_UL_MappingList(UIList):
    """UI list for mappings"""

    def draw_item(self, context, layout, data, item, icon, active_data, active_propname, index):
        mapping = item

        if self.layout_type in {'DEFAULT', 'COMPACT'}:
            row = layout.row(align=True)
            row.prop(mapping, "enabled", text="")
            row.label(text=mapping.osc_path if mapping.osc_path else "<no path>")
            row.label(text="→")
            if mapping.target_object:
                row.label(text=mapping.target_object.name, icon='OBJECT_DATA')
            else:
                row.label(text="<no target>", icon='ERROR')


class OSC_PT_MainPanel(Panel):
    """Main panel for OSC Machine"""
    bl_label = "OSC Machine"
    bl_idname = "OSC_PT_main_panel"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'OSC Machine'

    def draw(self, context):
        layout = self.layout
        settings = context.scene.osc_machine

        # Score loading section
        box = layout.box()
        box.label(text="OSC Score", icon='FILE')
        box.operator("osc_machine.load_score", icon='FILEBROWSER')

        if settings.score_message_count > 0:
            box.label(text=f"Messages: {settings.score_message_count}")
            box.label(text=f"Duration: {settings.score_duration:.2f}s")

        # Settings section
        box = layout.box()
        box.label(text="Animation Settings", icon='SETTINGS')
        box.prop(settings, "fps")
        box.prop(settings, "time_scale")
        box.prop(settings, "start_frame")


class OSC_PT_MappingsPanel(Panel):
    """Panel for managing mappings"""
    bl_label = "Mappings"
    bl_idname = "OSC_PT_mappings_panel"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'OSC Machine'

    def draw(self, context):
        layout = self.layout
        settings = context.scene.osc_machine

        # Mapping list
        row = layout.row()
        row.template_list(
            "OSC_UL_MappingList",
            "",
            settings,
            "mappings",
            settings,
            "active_mapping_index"
        )

        col = row.column(align=True)
        col.operator("osc_machine.add_mapping", icon='ADD', text="")
        col.operator("osc_machine.remove_mapping", icon='REMOVE', text="")

        # Mapping details
        if settings.active_mapping_index < len(settings.mappings):
            mapping = settings.mappings[settings.active_mapping_index]

            box = layout.box()
            box.prop(mapping, "enabled")
            box.prop(mapping, "osc_path")
            box.prop(mapping, "arg_index")

            box.separator()
            box.prop(mapping, "target_type")
            box.prop(mapping, "target_object")

            if mapping.target_type in {'OBJECT_LOCATION', 'OBJECT_ROTATION', 'OBJECT_SCALE'}:
                box.prop(mapping, "target_axis")
            elif mapping.target_type == 'CUSTOM_PROPERTY':
                box.prop(mapping, "target_property")

            box.separator()
            box.prop(mapping, "scale_factor")
            box.prop(mapping, "offset")

        # Apply buttons
        layout.separator()
        col = layout.column(align=True)
        col.scale_y = 1.5
        col.operator("osc_machine.apply_mappings", icon='PLAY')
        col.operator("osc_machine.clear_keyframes", icon='X')


# ============================================================================
# Registration
# ============================================================================

classes = (
    OSC_PG_Message,
    OSC_PG_Mapping,
    OSC_PG_SceneSettings,
    OSC_OT_LoadScore,
    OSC_OT_AddMapping,
    OSC_OT_RemoveMapping,
    OSC_OT_ApplyMappings,
    OSC_OT_ClearKeyframes,
    OSC_UL_MappingList,
    OSC_PT_MainPanel,
    OSC_PT_MappingsPanel,
)


def register():
    for cls in classes:
        bpy.utils.register_class(cls)

    bpy.types.Scene.osc_machine = PointerProperty(type=OSC_PG_SceneSettings)


def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)

    del bpy.types.Scene.osc_machine


if __name__ == "__main__":
    register()
