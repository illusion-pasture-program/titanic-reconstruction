"""Offline only. Run with MotionBricks and CrowdBricks on PYTHONPATH.
Steer the SOMA reference rig with original poses. No sample motions.
Convert generated transitions to shoulder-relative hand targets in millimetres.
"""
from pathlib import Path
import json
import numpy as np
from scipy.spatial.transform import Rotation as Rot
import warp as wp
from app.runtime.common.rig import load_rig_assets
from motionbricks.model.contract import ModelRig
from crowdbricks.batch import BatchGenerator, Request, token_bits, FROM_GAIT

wp.init()
wp.set_device('cuda:0')
assets = load_rig_assets(ModelRig.SOMA)
skeleton = assets.clip_registry.skeleton
reference = assets.reference_pose.numpy()
parents = skeleton._np_parent_indices
joint = skeleton.joint_index
# Desired upper-arm and forearm directions, forward / out / up.
rest = ((-.12,.16,-1),(.29,.04,-1))
actions = {
    'belt': (((.11,.27,-1),(.67,-.65,.73)), ((.12,.28,-1),(.65,-.54,.58))),
    'cold': (((.06,.21,-1),(.65,-1,.51)), ((.14,.08,-1),(.5,-1,.35))),
    'point': (((1,.28,-.1),(1,.12,.22)), rest),
    'shade': (((.85,.6,-.13),(-.24,-.76,1)), rest),
    'balance': (((.21,1,-.53),(.46,1,-.3)), ((.06,1,-.65),(.44,1,-.14))),
    'hold': (((.32,.31,-1),(1,-.78,.13)), ((.1,.29,-1),(1,-.49,-.02))),
    'call': (((.56,.37,-1),(.05,-.51,1)), rest),
    'haul': (((.7,.4,-1),(.85,-.45,.34)), ((.55,.2,-1),(.97,-.5,.62))),
}

def pose(sides):
    out = reference.copy()
    world = []
    for i, row in enumerate(out):
        parent = world[parents[i]] if i else Rot.identity()
        rotation = parent * Rot.from_quat(row[3:])
        for name, sign, dirs in zip(['Left','Right'], [1,-1], sides):
            for bone, (ahead, across, up) in zip(['Arm','ForeArm'], dirs):
                if i != joint(name+bone):
                    continue
                axis = rotation.apply([sign,0,0])
                goal = np.array([sign*across, up, ahead])
                goal /= np.linalg.norm(goal)
                rotation = Rot.from_quat([*np.cross(axis, goal),1+axis@goal])*rotation
                row[3:] = (parent.inv()*rotation).as_quat()
        world.append(rotation)
    # SOMA Y-up to MotionBricks runtime Z-up.
    out[0,:3] = [0,0,reference[0,1]]
    out[0,3:] = (Rot.from_euler('x',90,degrees=True)*world[0]).as_quat()
    return out

def wrists(frames):
    points, rotations = [], []
    for i, parent in enumerate(parents):
        local = Rot.from_quat(frames[:,i,3:])
        points.append(points[parent]+rotations[parent].apply(frames[:,i,:3]) if i else np.zeros((len(frames),3)))
        rotations.append(rotations[parent]*local if i else local)
    result = []
    for name in ['Left','Right']:
        wrist = points[joint(name+'Hand')]
        shoulder = points[joint(name+'Arm')]
        d = wrist-shoulder
        result.append(np.stack([-d[:,1],d[:,0],d[:,2]],axis=1)*1.13)
    return np.concatenate(result,axis=1)

def generate():
    gen = BatchGenerator(assets,batch=8,capacity=8,cache_dir='trt-cache')
    try:
        start = pose([rest,rest])
        tables = np.stack([pose(arms) for arms in actions.values()])
        gen.set_gait_targets(wp.array(np.repeat(tables[:,None],4,axis=1),dtype=wp.transform))
        seed = wp.array(start,dtype=wp.transform)
        requests = []
        for i in range(len(tables)):
            gen.seed(i,seed,(0,0,0,0,0,0,1))
            requests.append(Request(i,FROM_GAIT,i,token_bits=token_bits([8])))
        wp.synchronize()
        batch = gen.generate(requests,np.zeros(8,dtype=np.float32))
        wp.synchronize()
        data = gen.motion.numpy()
        clips = {}
        for i, (name,n) in enumerate(zip(actions,batch.frames)):
            path = wrists(data[i,:n])
            # Endpoints stay exact. Reject a bad take instead of shipping flips.
            error = np.linalg.norm(path[-1]-wrists(tables[i:i+1])[0])
            print(name,n,path[0].round(2),path[-1].round(2),round(error,3))
            if not np.isfinite(path).all() or error>.12:
                raise ValueError('Bad target '+name)
            clips[name] = np.rint(path*1000).astype(int).tolist()
        dest=Path(__file__).resolve().parents[1]/'src/walk/gestures.json'
        dest.write_text(json.dumps(clips,separators=(',',':'))+'\n',encoding='utf-8')
    finally:
        gen.close()

if __name__=='__main__':
    generate()
