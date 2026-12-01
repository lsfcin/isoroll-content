from _typeshed import Incomplete

PART_ROOTS: Incomplete
PIVOT_BONES: Incomplete
MUST_NOT_TORSO: Incomplete
KEEP_MATS: Incomplete

def load_posed_seedsan(arm_drop_deg: float = 32.0, trim_pants_below_z=None, strip_face_fn=None): ...
def prepare_seedsan(mat_name, tex_name, pre_edit=None, **load_kwargs): ...
def split_wear_into_parts(wear, bone_to_part): ...
