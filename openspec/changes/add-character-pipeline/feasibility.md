## Feasibility runs (2026-12-11, Linux cloud session: 4 cores, 16 GB, no GPU, software WebGL)

Test runs to find out what works on the cloud box before building anything. Scratch files only; nothing was committed from them.

| Check | Result |
|---|---|
| Skinned character in the player path | `CesiumMan.glb` (Khronos sample, CC-BY 4.0): 1 skinned mesh, bones, 1 clip. It plays in three.js with `AnimationMixer.setTime` (film time) next to the Sculta room, with HDRI light, bloom and depth of field, in software WebGL. |
| GPU | None in the cloud (`nvidia-smi` missing). **UniRig can't run here.** It needs a CUDA GPU with more than 8 GB of video memory: the laptop or a rented GPU. |
| Make-It-Animatable (hosted) | The Hugging Face Space is RUNNING on ZeroGPU (A10G), Gradio 5.50. The `/pipeline` endpoint takes a glb and settings, and returns the joints, skin weights and an animatable model. Its bone names are the Mixamo set (Hips, Spine, LeftUpLeg, ...), which matches design decision 1. **An anonymous call from the cloud was refused with HTTP 429** (the shared IP's rate limit), so the backend needs a Hugging Face token (`HF_TOKEN`, through the cloud environment's credential form, never in the repo) and is limited by ZeroGPU quota. A retry after the rate-limit window got through to the Space and was refused by ZeroGPU: "You have exceeded your ZeroGPU quota (60s requested vs. 0s left) … Authenticate with a Hugging Face token for more quota". One rig asks for about 60 s of GPU time. Without a token, the hosted backend can't be used from the cloud. |
