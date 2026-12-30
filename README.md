# Acid-90

A small acid groovebox for the Tandy Color Computer 3, in stereo through the Orchestra-90 cartridge. Inspired by ReBirth. By Tee Noodle, using Claude Opus 5.6.

## [▶ Play it now in your browser](https://tee-noodle.github.io/acid-90/play/)

No CoCo needed. Click the smiley, wait about 15 seconds, then click PLAY on the screen or press SPACE. A mouse, a finger or a keyboard all work.

[![Watch the Acid-90 1.2 video on YouTube](screenshots/video-1.2.png)](https://www.youtube.com/watch?v=pIsC2Ifsmmc)

*Click the picture for the 1.2 video. The CoCo 3 parts were recorded in a simulator running the real program.*

![Golgotrak, one of the picture sets of the player, on a real CoCo 3 with a CM-8 monitor](screenshots/real-golgotrak.jpg)

*Cold Wire, the new demo song, on a real CoCo 3.*

The first video, from an earlier version: [Acid-90 demo](https://www.youtube.com/watch?v=6py0u7U4nY0) (55 seconds).

**[Download the disk: ACID90.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/ACID90.DSK)** (version 1.2, or see [all releases](https://github.com/tee-noodle/acid-90/releases))

## New: a new Studio, for mouse, touch and phone

[![The new Acid-90 Studio](screenshots/studio.png)](https://tee-noodle.github.io/acid-90/studio/)

- **Everything on one screen.** The machine, your drums, colours, waves and the jam timeline sit together, in the pixels and the colours of the CoCo program. Pick another colour set and the whole page changes with it.
- **Click or tap the machine itself:** steps, sliders, patterns, tempo, mutes, PLAY. The keys still work, and the KEYS button lists them.
- **On a phone** it has a layout of its own, with big buttons. Turn the phone sideways to jam.
- **Full screen** gives the timeline more room. On a big screen you see the knobs of BASS and ACID together.
- **Save a jam as MP3 or WAV.** The SAVE window makes a sound file of any of your songs, much faster than it plays. No CoCo needed to share your music.
- **ReBirth songs** now change wave and wobble during the song, closer to the original.
- [The simple player page](https://tee-noodle.github.io/acid-90/play/) works with mouse and touch too.

This is all in the browser. The disks are still version 1.2, and the songs and changes you had in the Studio are still there.

## New in 1.2: NOW WITH 100% MORE GIANT KILLER ROBOTS

- **Golgotrak**, a grinning giant robot, punches to the beat in [the player](#a-disk-that-only-plays): four new pictures, on a [ready-made disk](https://github.com/tee-noodle/acid-90/raw/main/disk/GOLGOTRK.DSK) or on your own from the Studio.
- **Jams remember your hands.** Turn the knobs of BASS and ACID, or change their wave, range and wobble, and the jam plays it all back.
- **Swing**, in three strengths, with B. It is saved with the song.
- **Undo** with CTRL + Z, for notes, copies and clears. Once more is redo.
- **Cold Wire**, a second demo song: darkwave, with swing and moving knobs. Press L, 2, then P.
- A bar counter for jams, and a border in the colours of the theme.
- A CoCo 1 or 2 now gets a clear message instead of `?SN ERROR`.
- **[The Studio](#acid-90-studio)** shows a jam as a timeline: draw the knob moves with the mouse.
- **[Inside Acid-90](docs/Inside-Acid-90.pdf)**, the paper on how it all works, now covers 1.2. PDF, 20 pages, told by Claude.

Your old songs still load. Save a copy of your old disk first: your songs are inside it.

**Have version 1.0?** Please get this one. Version 1.0 crashed on a real CoCo 3 with a Multi-Pak and an Orchestra-90, right after the smiley question.

## Acid-90 Studio

**[▶ Open the Studio in your browser](https://tee-noodle.github.io/acid-90/studio/)** and make an Acid-90 of your own. No CoCo and no install needed. The real program runs in the page, your changes go in while it plays, and at the end you get a disk for your CoCo.

[![Acid-90 Studio in full screen, with the knobs of bass and acid](screenshots/studio-full-screen.png)](https://tee-noodle.github.io/acid-90/studio/)

| On a phone | Sideways |
|---|---|
| <img src="screenshots/studio-phone.png" alt="The Studio on a phone" width="260"> | <img src="screenshots/studio-phone-sideways.png" alt="The Studio on a phone held sideways" width="520"> |

- **Drums:** drop in your own samples, for all 8 drums.
- **Colours:** 12 ready-made colour sets, or change one colour at a time.
- **Waves:** two sliders, Bite and Fold, make your own tones for bass and acid.
- **Jams:** build and fix your jam bar by bar, on the timeline under the machine. The knobs are lines with dots you can drag, and waves, range and wobble are markers on the timeline.
- **Swing:** off, 1, 2 or 3.
- **Ready-made songs:** Groove In and Cold Wire, to play with and to take apart.
- **ReBirth:** bring in your old ReBirth 2 songs (.rbs) as patterns and a jam. It is a starting point, not a copy of how they sounded: Acid-90 has two drum voices, and effects are left out. Knob moves and shuffle come along as far as they fit.
- **Edition name:** your disk shows it while loading.
- **SAVE** makes the disk, or an MP3 or WAV of a jam, and **OPEN** opens a disk to go on with. MP3 files are made with [LAME](https://lame.sourceforge.io) ([license](studio/lame-license.txt)).

Your songs and changes stay in your browser. Save a disk to keep them safe.

[![Watch the first Acid-90 Studio video on YouTube](screenshots/studio-video.png)](https://www.youtube.com/watch?v=G1k-qSCxciY)

*Click the picture for the first Studio video, 64 seconds. It shows the look of an earlier version. The CoCo 3 parts were recorded in a simulator running the real program.*

### A disk that only plays

Got a few songs? The SAVE window also makes a disk that plays them one after another with their jams, over pictures that move with the music. Give it to your friends. Start it with `RUN"PLAYER"`.

**[Download a ready-made one: GOLGOTRK.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/GOLGOTRK.DSK)**. It plays Cold Wire and Groove In over the four Golgotrak pictures. Like Acid-90 it needs a CoCo 3 with 512K and an Orchestra-90. Type `RUN"PLAYER"` and watch. The first one, [NOODLEPL.DSK](https://github.com/tee-noodle/acid-90/raw/main/disk/NOODLEPL.DSK), is still there too: one song, made in the Studio.

![Golgotrak](screenshots/golgotrak.png)

![The player disk](screenshots/player.png)

- Four sets of pictures: The trip, Night shift, L33T and Golgotrak.
- Or make your own from any image: Echoes, Melt, Freeze or Bubbles.
- Your own text scrolls by.
- Room for about 5 to 18 songs, depending on how busy they are, all with the same drums and waves.

| Key in the player | Does |
|---|---|
| Left, right | Another song |
| V, C | Another picture, other colours |
| 1 to 4 | Mute |
| R | Repeat |
| SPACE | Pause, and go on. V and C still work |

## You need

- A CoCo 3 with 512K. The normal 6809 is fine.
- An Orchestra-90 for the sound, or a compatible card like the [CoCoDAC-16](https://thezippsterzone.com/mpis-coco-sdc-etc/). Without one everything works, but silently.
- A disk drive or CoCo SDC, in a Multi-Pak together with the Orchestra-90.
- An RGB monitor, a composite monitor or a TV.

No hardware? [Play it in your browser](https://tee-noodle.github.io/acid-90/play/). It also runs in the VCC emulator: load the FD502 and Orchestra-90 modules in the Multi-Pak, leave the switch on the FD502, and set 512K. For the XRoar emulator, see [below](#in-the-xroar-emulator).

## Tested on

| Machine | Notes |
|---|---|
| Real CoCo 3 | Version 1.2. 512K, stock 6809, CoCo SDC and a real Orchestra-90 in a Multi-Pak |
| [CoCoDAC-16](https://thezippsterzone.com/mpis-coco-sdc-etc/) | Version 1.2. A modern card by Zippster that works like an Orchestra-90. Acid-90 found it as an Orchestra-90 and played perfectly. Tested by Exile In Paradise, thank you! |
| CoCo-FPGA (Cédric Beaudoin's device) | Version 1.0. Worked right away. Its firmware seems to have Orchestra-90 support on by default. |
| VCC emulator | Version 1.2, with the FD502 and Orchestra-90 modules |
| XRoar emulator | Version 1.2 on Linux, 1.1.1 on Windows, with the [settings file](#in-the-xroar-emulator) |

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
- 16 steps, 60 to 200 BPM, with swing
- 32 patterns in 4 banks, switched live, all tracks together or one at a time
- Jams: record your pattern changes, mutes, knobs, waves, range and wobble, and play them back
- One-step undo
- Mixer with volume and mute per track, left, centre or right for the synths, and level meters
- 320x192 in 16 colours, 4 colour schemes, for RGB or composite/TV
- 4 songs saved on the disk, two of them ready to play
- Written in 6809 assembly. [Inside Acid-90](docs/Inside-Acid-90.pdf) explains how it works

## Keys

Press `?` in the program for this list.

| Key | Does |
|---|---|
| SPACE | Play, stop |
| < > | Slower, faster (no SHIFT needed) |
| B | Swing: off, 1, 2, 3 |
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
| CTRL + Z | Undo the last clear, copy or note change. Again: redo |

In the drums, use the arrows and ENTER. In the mixer, left and right pick a track, up and down its volume, and ENTER its side.

## Jams and songs

- A jam records which pattern plays when, for all tracks or one, every mute, every turn of the five knobs of BASS and ACID, and their wave, range and wobble. You can play along with it, and turn things while it plays. It doesn't record volumes, tempo or swing, and if you change a pattern later, the jam plays the changed one.
- There is room for about 160 knob moves and sound changes in one jam. After that it says KNOBFULL, and the rest of the jam still records.
- Saving a song saves everything, the jam too. The number at the bottom left is the song you last loaded or saved.
- On a new disk, song 1 is Groove In, with the starting patterns, and song 2 is Cold Wire. Both have a jam of about 2 minutes. Load one with L and its number, and P plays the jam. They stay until you save over them.
- Songs from older versions load in 1.2. Songs from 1.2 load in 1.1.1, which plays the jam without knob moves, sound changes and swing.
- Songs are saved on the program disk, so keep a copy of the disk, and keep your old disk when you update.

## If something is wrong

- **CRC ERROR or DISK ERROR while loading:** it tries again by itself. If it keeps happening, clean and reseat the disk controller, the SDC and its card. BREAK stops it.
- **"Not sure, just try it":** the program looks for the Orchestra-90's own ROM. A copy without that ROM can still make sound, so just carry on.
- **The disk is missing from the CoCo SDC's list:** take ( ) out of the file name. Browsers add a (1) when you save the same name twice, and the SDC doesn't show those files.
- **"This disk needs a CoCo 3", or `?SN ERROR IN 5` with an older version:** the machine is a CoCo 1 or 2. In an emulator, switch it to CoCo 3.
- **No sound:** check the audio cables from the Orchestra-90.
- **Wrong colours:** start again and pick the other smiley.

Found a bug or have an idea? Open an issue, and say which machine or emulator you use.

## Screens

Version 1.2, in the XRoar emulator. The last one is a real CoCo 3.

| | |
|---|---|
| ![Acid](screenshots/acid.png) | ![Drums](screenshots/drums.png) |
| ![Mixer](screenshots/mixer.png) | ![Cold Wire in the blue colour scheme](screenshots/bass-blue.png) |
| ![Bass](screenshots/bass.png) | ![System check](screenshots/system-check.png) |
| ![Loading](screenshots/loading.png) | ![Help](screenshots/help.png) |
| ![Credits](screenshots/credits.png) | ![Cold Wire on a real CoCo 3](screenshots/real-cold-wire.jpg) |

Greetz to HardcoreGunther, Gog and Sporadic Mongoose, and to Craig, who found us 3 cycles.
