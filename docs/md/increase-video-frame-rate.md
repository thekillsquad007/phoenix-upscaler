---
title: "Increase video frame rate to 60 fps with AI interpolation | Phoenix Upscaler"
description: "Turn 24, 25 or 30 fps video into smooth 50 or 60 fps with AI frame interpolation on your NVIDIA or AMD GPU, without wobble or ghosting."
url: https://getphoenixlabs.com/increase-video-frame-rate
---

Frame interpolation

# How to increase a video's frame rate to 60 fps

Frame interpolation makes video smoother by creating new frames between the real ones, so 25 or 30 fps plays at 50 or 60. AI interpolation does this far better than the old blending methods, but fast motion and scene cuts still need care.

Updated 17 December 2026

## How AI frame interpolation works

The software looks at two neighbouring frames, works out how every part of the picture moved, and draws the frame halfway between. Do that for every pair and 30 fps becomes 60. Older methods just blended the two frames, which gives ghosting. Optical-flow AI models like RIFE draw a real in-between picture.

## Where it goes wrong

- **Scene cuts.** A frame "between" two different shots is a smeared mix. Good tools detect cuts and repeat a frame instead.
- **Fast motion and thin parts.** A car's antenna, a spoiler or a swinging arm can wobble or ripple when the motion is large. A slower, higher-quality setting helps most here.
- **Hands, text and fences.** Repeating patterns confuse motion estimation.

Always check a few seconds of the hardest motion in your clip before you run the whole thing.

## 24, 25, 30, 50 or 60?

Pick the target that matches where the video will be watched. 60 fps for screens and online video in NTSC countries, 50 fps for PAL broadcast or European projects. 2× (24 to 48, 30 to 60) keeps every original frame and only adds new ones in between. That's the cleanest choice when it fits.

## Keep the picture untouched

If you only want smoother motion, use an interpolation-only mode, so the picture isn't re-processed, and save to an editing codec like ProRes 422 HQ so nothing is lost before your edit.

## Doing it with Phoenix

[Phoenix Upscaler](https://getphoenixlabs.com/upscaler) interpolates to 2×, 50 or 60 fps on your own NVIDIA or AMD graphics card. Choose "Smooth motion only" to leave the picture untouched, pick Best for fast motion or Fast for quick jobs, and it detects scene cuts on its own. It saves 10-bit ProRes 422 HQ, MP4 or lossless FFV1. You can also restore and upscale in the same run.

## Questions

### Can I convert 30 fps to 60 fps without losing quality?

Yes. 2× interpolation keeps every original frame and adds one new frame between each pair, and an interpolation-only mode leaves the picture itself untouched. Save to ProRes or a lossless codec to avoid another round of compression.

### Why do moving objects wobble after interpolation?

The model has to guess how parts of the picture moved, and with large, fast motion it sometimes guesses wrong on thin or small parts. Use the highest quality setting, and check the hardest shot first.

### Does frame interpolation work on AMD graphics cards?

Phoenix's interpolation runs on AMD Radeon and NVIDIA GeForce cards on Windows and Linux.

### Should I interpolate before or after upscaling?

Upscale first, then interpolate. The motion model works better on a cleaner picture. Phoenix does both in that order when you ask for both.

## Try it on your own footage

The free download restores 60-second clips with a small watermark, Generative and 4× included. Judge the result on a clip you care about.

[Download Phoenix](https://getphoenixlabs.com/upscaler#download)
