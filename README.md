# Acid-90

A small acid groovebox for the Tandy Color Computer 3, in stereo through the Orchestra-90 cartridge. Inspired by ReBirth. By Tee Noodle, using Claude Opus 5.6.

## [▶ Play it now in your browser](https://tee-noodle.github.io/acid-90/play/)

No CoCo needed. Click the smiley, wait about 15 seconds, then press SPACE.

[![Watch the Acid-90 demo on YouTube](screenshots/video.png)](https://www.youtube.com/watch?v=6py0u7U4nY0)

**[Watch the demo on YouTube](https://www.youtube.com/watch?v=6py0u7U4nY0)** (55 seconds, recorded in a simulator running the real program)

**[Download the disk: ACID90.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/ACID90.DSK)** (version 1.1, or see [all releases](https://github.com/tee-noodle/acid-90/releases))

**New in 1.1:** record a jam and play it back, clear all the notes, and start a blank song. Your old songs still load.

**Have version 1.0?** Please get this one. Version 1.0 crashed on a real CoCo 3 with a Multi-Pak and an Orchestra-90, right after the smiley question.

## You need

- A CoCo 3 with 512K. The normal 6809 is fine.
- An Orchestra-90 for the sound. Without one everything works, but silently.
- A disk drive or CoCo SDC, in a Multi-Pak together with the Orchestra-90.
- An RGB monitor, a composite monitor or a TV.

No hardware? [Play it in your browser](https://tee-noodle.github.io/acid-90/play/). It also runs in the VCC emulator: load the FD502 and Orchestra-90 modules in the Multi-Pak, leave the switch on the FD502, and set 512K.

## Tested on

| Machine | Notes |
|---|---|
| Real CoCo 3 | Version 1.1. 512K, stock 6809, CoCo SDC and a real Orchestra-90 in a Multi-Pak |
| CoCo-FPGA (Cédric Beaudoin's device) | Version 1.0. Worked right away. Its firmware seems to have Orchestra-90 support on by default. |
| VCC emulator | Version 1.1, with the FD502 and Orchestra-90 modules |

Running it on something else? Open an issue and tell us how it went.

## Start it

1. Set the Multi-Pak switch to the slot of the disk or SDC, not the Orchestra-90.
2. Type `RUN"ACID90"`
3. Press the number of the smiley that is yellow. That sets the colours.
4. Wait for the download and the cooking, then press SPACE.

## What it does

- 4 voices at about 10,100 samples per second: bass, acid and 2 drum voices. The Orchestra-90 is two 8-bit DACs, so the CPU makes every sample.
- 2 acid-style synths: 6 waves, cutoff, resonance, envelope, decay, accent, slide, and a wobble in time with the beat
- 8 drum sounds, 808-style: kick, snare, clap, rim, closed hat, open hat, cowbell, conga
- 16 steps, 60 to 200 BPM
- 32 patterns in 4 banks, switched live, all tracks together or one at a time
- Jams: record your pattern changes and mutes, and play them back
- Mixer with volume and mute per track, left, centre or right for the synths, and level meters
- 320x192 in 16 colours, 4 colour schemes, for RGB or composite/TV
- 4 songs saved on the disk
- Written in 6809 assembly

## Keys

Press `?` in the program for this list.

| Key | Does |
|---|---|
| SPACE | Play, stop |
| < > | Slower, faster (no SHIFT needed) |
| G H J K | Bass, acid, drums, mixer |
| 1 to 8 | Play that pattern from the next bar. Twice: right now |
| CTRL + 1 to 8 | The same, only for the track on screen |
| F1 F2 | Bank A to D |
| V, then 1 to 8 | Copy what plays to that pattern |
| CTRL + R | Record a jam from the next bar. Again, or SPACE: stop |
| P | Play the jam |
| M, C | Mute, colours |
| Arrows, ENTER | Move and set the note, note on or off |
| O A S | Octave, accent, slide |
| Z X N | Wave, range, wobble |
| Q W, E R | Cutoff, resonance |
| T Y, U I, D F | Envelope, decay, accent amount |
| CTRL + S, then 1 to 4 | Save a song |
| L, then 1 to 4 | Load a song. An empty slot asks BLANK?: press the number again for a song without notes |
| CTRL + C or CLEAR | Clear all the notes and the jam. Same key again: only this bank. ENTER does it, any other key cancels |

In the drums, use the arrows and ENTER. In the mixer, left and right pick a track, up and down its volume, and ENTER its side.

## Jams and songs

- A jam records which pattern plays when, for all tracks or one, and every mute. You can play along with it. It doesn't record sounds, volumes or tempo, and if you change a pattern later, the jam plays the changed one.
- Saving a song saves everything, the jam too. The number at the bottom left is the song you last loaded or saved.
- On a new disk, song 1 holds the starting patterns, so L then 1 brings them back until you save over it.
- Songs from older versions load in 1.1. Songs from 1.1 load in 1.0.1, without their jam.
- Songs are saved on the program disk, so keep a copy of the disk, and keep your old disk when you update.

## If something is wrong

- **CRC ERROR or DISK ERROR while loading:** it tries again by itself. If it keeps happening, clean and reseat the disk controller, the SDC and its card. BREAK stops it.
- **"Not found, maybe silent":** the program looks for the Orchestra-90's own ROM. A copy without that ROM can still make sound, so just carry on. VCC says it too when it doesn't find its ORCH90.ROM file.
- **No sound:** check the audio cables from the Orchestra-90.
- **Wrong colours:** start again and pick the other smiley.

Found a bug or have an idea? Open an issue, and say which machine or emulator you use.

## Screens

These are from version 1.0, so a few details look different in 1.1.

| | |
|---|---|
| ![Acid](screenshots/acid.png) | ![Drums](screenshots/drums.png) |
| ![Mixer](screenshots/mixer.png) | ![Blue colour scheme](screenshots/bass-blue.png) |
| ![Bass](screenshots/bass.png) | ![System check](screenshots/system-check.png) |
| ![Loading](screenshots/loading.png) | ![Help](screenshots/help.png) |
| ![Credits](screenshots/credits.png) | ![Acid-90 playing](screenshots/in-action.png) |

Greetz to HardcoreGunther and Gog.
