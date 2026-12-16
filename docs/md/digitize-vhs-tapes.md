---
title: "How to digitize VHS tapes at home (and restore them) | Phoenix Upscaler"
description: "What you need to convert VHS to digital at home: VCR, capture device, settings that keep quality, and how to clean up the capture afterwards."
url: https://getphoenixlabs.com/digitize-vhs-tapes
---

VHS to digital

# How to digitize VHS tapes at home, then restore them

Converting VHS to digital at home takes a working VCR, a capture device and an evening. The capture is where most quality is won or lost. Restoration can clean up a good capture, but it can't save a bad one.

Updated 17 December 2026

## What you need

- **A working VCR.** Clean the heads first. A dirty head causes most snow and dropouts. If you can, use a better deck (S-VHS decks often play standard VHS more cleanly).
- **A capture device.** A USB video capture adapter with composite or S-Video input. S-Video gives a cleaner picture than the yellow composite plug when your deck has it.
- **Capture software.** OBS Studio or VirtualDub2 are free. Many cheap USB converters ship with their own software, which often compresses heavily. Use OBS instead if you can.

## Capture settings that keep quality

- Capture at the tape's native size: 720×480 (NTSC) or 720×576 (PAL). Don't upscale during capture.
- Keep it interlaced. Don't let the capture software deinterlace. Do that later with a proper deinterlacer.
- Use a high bitrate or a lossless codec. Files get big (about 20 to 30 GB per hour lossless), but you only capture once.
- Record a few seconds before and after each recording so nothing gets cut off.

## Common problems

- **Jittery line at the bottom of the frame.** That's head-switching noise, normal on every VHS. It can be masked or cleaned afterwards.
- **Picture rolls or drops out.** Try another VCR, or a capture device with a time base corrector (TBC).
- **Colours bleed past edges.** Chroma bleed is part of how VHS stores colour. It can be reduced in restoration.

## Then restore it

Once you have a clean capture, [Phoenix Upscaler](https://getphoenixlabs.com/upscaler) deinterlaces it, removes noise, reduces chroma bleed and head-switching noise, and rebuilds detail up to 4K on your own PC. Keep the original capture as your archive master, and save the restore as MP4 for watching, or as ProRes or FFV1 for editing and archiving. See [VHS restoration](https://getphoenixlabs.com/vhs-restoration-software) for the restoring side in detail.

## Questions

### What's the cheapest way to digitize VHS?

A working VCR, a $15 to $30 USB capture adapter and OBS Studio (free). The VCR's condition matters more than the adapter.

### Should I use a VHS to USB converter?

Yes, that's the usual way. Avoid the ones that only record to their own compressed format, and capture in OBS or VirtualDub2 at the full 720×480 or 720×576 instead.

### Should I deinterlace while capturing?

No. Capture interlaced and deinterlace afterwards with a good deinterlacer. The software built into cheap capture devices is usually the worst option.

### Can I make my VHS look HD?

Restoration makes a clean VHS capture look clearly sharper and cleaner at 1080p or 4K. It won't look like footage shot on a modern camera, because the tape never recorded that detail.

## Try it on your own footage

The free download restores 60-second clips with a small watermark, Generative and 4× included. Judge the result on a clip you care about.

[Download Phoenix](https://getphoenixlabs.com/upscaler#download)
