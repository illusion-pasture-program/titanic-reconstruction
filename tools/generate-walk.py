"""Generate steady SOMA walking takes offline using Kimodo with a deck route as conditioning."""
import os
from pathlib import Path
import sys
import numpy as np
import torch

lab=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(lab/'refs/kimodo'))
os.environ.update(HF_HOME=str(lab/'hf'),HF_HUB_OFFLINE='1',LOCAL_CACHE='true',HF_HUB_DISABLE_PROGRESS_BARS='1')
from kimodo.model.load_model import load_model
from kimodo.constraints import Root2DConstraintSet

class NoText(torch.nn.Module):
    def forward(self,texts):
        assert all(not t for t in texts)
        return torch.zeros((len(texts),1,4096)),[0]*len(texts)

torch.set_num_threads(4)
model=load_model('Kimodo-SOMA-RP-v1.2',device='cuda',text_encoder=NoText())
assert model.fps==30
frames=181
idx=torch.arange(0,frames,6,device='cuda')
for seed,speed in [(1914,1.22),(1915,1.32),(1916,1.12),(1917,1.25)]:
    torch.manual_seed(seed)
    root=torch.stack([idx*0.,idx*speed/30],dim=1)
    heading=torch.zeros_like(root)
    heading[:,0]=1
    path=Root2DConstraintSet(model.skeleton,idx,root,global_root_heading=heading)
    with torch.inference_mode():
        result=model(prompts=[''],constraint_lst=[path],num_frames=frames,cfg_weight=[0.,2.],
            num_denoising_steps=48,post_processing=False,return_numpy=False,progress_bar=lambda x:x)
    xyz=result['posed_joints'][0].cpu().numpy()
    assert np.isfinite(xyz).all() and xyz.shape==(frames,77,3)
    np.savez_compressed(lab/'output'/f'promenade-{seed}.npz',xyz=xyz,seed=seed,speed=speed)
    print(seed,xyz[-1,0]-xyz[0,0],xyz[::8,69,1].round(2))
