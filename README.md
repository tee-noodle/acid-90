# Acid-90

A small acid groovebox for the Tandy Color Computer 3, in stereo through the Orchestra-90 cartridge. Inspired by ReBirth. By Tee Noodle, using Claude Opus 5.6.

## [▶ Play it now in your browser](https://tee-noodle.github.io/acid-90/play/)

No CoCo needed. Click the smiley, wait about 15 seconds, then press SPACE.

[![Watch the Acid-90 demo on YouTube](screenshots/video.png)](https://www.youtube.com/watch?v=6py0u7U4nY0)

**[Watch the demo on YouTube](https://www.youtube.com/watch?v=6py0u7U4nY0)** (55 seconds, recorded in a simulator running the real program)

**[Download the disk: ACID90.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/ACID90.DSK)** (version 1.1.1, or see [all releases](https://github.com/tee-noodle/acid-90/releases))

**New: [Acid-90 Studio](#acid-90-studio).** Your own drums, colours, waves and jams, and disks that only play your songs, all made in the browser.

**New: [Inside Acid-90](docs/Inside-Acid-90.pdf).** How it all works, for CoCo coders and the curious: the sound routine cycle by cycle, waves cooked in RAM, GIME palette tricks, the memory map, a map of the code and the Studio. PDF, 15 pages, told by Claude.

**New in 1.1.1:** song 1 comes with a 2 minute jam. Press L, 1, then P. The system check also finds the Orchestra-90 in VCC more often.

**New in 1.1:** record a jam and play it back, clear all the notes, and start a blank song. Your old songs still load.

**Have version 1.0?** Please get this one. Version 1.0 crashed on a real CoCo 3 with a Multi-Pak and an Orchestra-90, right after the smiley question.

## Acid-90 Studio

**[▶ Open the Studio in your browser](https://tee-noodle.github.io/acid-90/studio/)** and make an Acid-90 of your own. No CoCo and no install needed. The real program runs in the page, your changes go in while it plays, and at the end you get a disk for your CoCo.

[![Watch the Acid-90 Studio video on YouTube](screenshots/studio-video.png)](https://www.youtube.com/watch?v=G1k-qSCxciY)

**[Watch the Studio video on YouTube](https://www.youtube.com/watch?v=G1k-qSCxciY)** (64 seconds, the CoCo 3 parts recorded in a simulator running the real program)

[![Acid-90 Studio](screenshots/studio.png)](https://tee-noodle.github.io/acid-90/studio/)

- **Drums:** drop in your own samples, for all 8 drums.
- **Colours:** 12 ready-made colour sets, or change one colour at a time.
- **Waves:** two sliders, Bite and Fold, make your own tones for bass and acid.
- **Jams:** build and fix your jam bar by bar, under the machine.
- **ReBirth:** bring in your old ReBirth 2 songs (.rbs) as patterns and a jam. It is a starting point, not a copy of how they sounded: Acid-90 has two drum voices, and effects and most knob moves are left out.
- **Edition name:** your disk shows it while loading.
- **Save DSK** makes the disk, and **Open DSK** opens one to go on with.

Your songs and changes stay in your browser. Save a disk to keep them safe.

### A disk that only plays

Got a few songs? The Player tab makes a disk that plays them one after another with their jams, over pictures that move with the music. Give it to your friends. Start it with `RUN"PLAYER"`.

**[Download a ready-made one: NOODLEPL.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/NOODLEPL.DSK)**. It plays one song, a 2 minute jam, over four pictures. Made in the Studio, and like Acid-90 it needs a CoCo 3 with 512K and an Orchestra-90. Type `RUN"PLAYER"` and watch.

![The player disk](screenshots/player.png)

- Three sets of pictures: The trip, Night shift and L33T.
- Or make your own from any image: Echoes, Melt, Freeze or Bubbles.
- Your own text scrolls by.
- Room for about 13 to 18 songs, all with the same drums and waves.

| Key in the player | Does |
|---|---|
| Left, right | Another song |
| V, C | Another picture, other colours |
| 1 to 4 | Mute |
| R | Repeat |
| SPACE | Pause, and go on. V and C still work |

## You need

- A CoCo 3 with 512K. The normal 6809 is fine.
- An Orchestra-90 for the sound. Without one everything works, but silently.
- A disk drive or CoCo SDC, in a Multi-Pak together with the Orchestra-90.
- An RGB monitor, a composite monitor or a TV.

No hardware? [Play it in your browser](https://tee-noodle.github.io/acid-90/play/). It also runs in the VCC emulator: load the FD502 and Orchestra-90 modules in the Multi-Pak, leave the switch on the FD502, and set 512K. For the XRoar emulator, see [below](#in-the-xroar-emulator).

## Tested on

| Machine | Notes |
|---|---|
| Real CoCo 3 | Version 1.1.1. 512K, stock 6809, CoCo SDC and a real Orchestra-90 in a Multi-Pak |
| CoCo-FPGA (Cédric Beaudoin's device) | Version 1.0. Worked right away. Its firmware seems to have Orchestra-90 support on by default. |
| VCC emulator | Version 1.1.1, with the FD502 and Orchestra-90 modules |
| XRoar emulator | Version 1.1.1, on Windows, with the [settings file](#in-the-xroar-emulator) |

Running it on something else? Open an issue and tell us how it went.

## Start it

1. Set the Multi-Pak switch to the slot of the disk or SDC, not the Orchestra-90.
2. Type `RUN"ACID90"`
3. Press the number of the smiley that is yellow. That sets the colours.
4. Wait for the download and the cooking, then press SPACE.

## In the XRoar emulator

XRoar normally plugs in only the disk drive, so you get no sound. This small settings file plugs in the disk and the Orchestra-90 together, and starts a CoCo 3 with 512K and an RGB monitor.

1. Get [XRoar](https://www.6809.org.uk/xroar/). You need your own ROM files for it: `coco3.rom`, `disk11.rom` and `orch90.rom`.
2. Save [xroar.conf](https://github.com/tee-noodle/acid-90/raw/main/xroar/xroar.conf) in the same folder as `xroar.exe`. Or make a text file with that name, with this in it:

   ```
   default-machine coco3

   machine coco3
     ram 512
     tv-input rgb
     machine-cart acid90

   cart acid90
     cart-type mpi
     mpi-load-cart 0=orch90
     mpi-load-cart 3=rsdos
     mpi-slot 3
   ```

   Have an `xroar.conf` already? Add these lines to the end of it.
3. Start XRoar, press CTRL + 1 and pick `ACID90.DSK`.
4. Type `RUN"ACID90"`. The check should say that it found the Orchestra-90.

**CAPS LOCK is the CoCo's CTRL key in XRoar.** XRoar keeps the PC's CTRL key for itself, and CTRL + R resets the CoCo. So CAPS LOCK + S saves a song and CAPS LOCK + R records a jam. HOME is the CLEAR key.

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
- Written in 6809 assembly. [Inside Acid-90](docs/Inside-Acid-90.pdf) explains how it works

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
- On a new disk, song 1 holds the starting patterns and a 2 minute jam. L then 1 brings them back until you save over it, and P plays the jam.
- Songs from older versions load in 1.1. Songs from 1.1 load in 1.0.1, without their jam.
- Songs are saved on the program disk, so keep a copy of the disk, and keep your old disk when you update.

## If something is wrong

- **CRC ERROR or DISK ERROR while loading:** it tries again by itself. If it keeps happening, clean and reseat the disk controller, the SDC and its card. BREAK stops it.
- **"Not sure, just try it":** the program looks for the Orchestra-90's own ROM. A copy without that ROM can still make sound, so just carry on.
- **The disk is missing from the CoCo SDC's list:** take ( ) out of the file name. Browsers add a (1) when you save the same name twice, and the SDC doesn't show those files.
- **`?SN ERROR IN 5`:** that is a CoCo 2. The program needs a CoCo 3. In an emulator, switch the machine to CoCo 3.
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
