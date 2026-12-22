import {Config} from '@remotion/cli/config';

// Local Studio / renders use the GPU via ANGLE (Remotion's recommendation for
// Three.js on a desktop). Coldframe passes --gl=swangle on CPU-only runners.
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
