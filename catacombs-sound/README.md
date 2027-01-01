# The sound of the Newent Catacombs

The music and voices of the game within the game. The Python here writes and plays them; nothing was recorded for it, and no tune is taken from anyone.

| File | What it makes |
|---|---|
| `catacombs.py` | the ten-minute ominous piece that goes round under the whole game: `music.mp3`, and `music.json` with the second at which it begins again over its own ending |
| `films.py` | the music of the winning film (`triumph.wav`, 4:50) and the failure (`failure.wav`, goes on into the dark and fades with the last words), cut to the films' times |
| `films.py`, `fall` | the music of the longer failure film that is still to be made (`fall.wav`, 1:46) |
| `voices.py` | everything spoken, with its words at the top, and the Forsaken's roar and laugh |
| `score.py` | how music is written down |
| `orchestra.py` | how it is played: real recordings, seated in a made-up stone hall |

The game's files are in `map/src/catacombs/files/sound/`. The films' music and voices go into the films, so they are kept with the project's files, not here.

## Making them again

    git clone --depth 1 https://github.com/sgossner/VSCO-2-CE                       # about 4 GB with its history folder
    apt-get install fluidsynth ffmpeg musescore-general-soundfont-lossless
    pip install numpy scipy soundfile numba kokoro-onnx onnx
    VSCO=<that folder> CACHE=<somewhere> python3 catacombs.py ../map/src/catacombs/files/sound     # about a minute and a half
    VSCO=<that folder> CACHE=<somewhere> python3 films.py <folder>
    python3 voices.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin> game ../map/src/catacombs/files/sound
    python3 voices.py <the same> films <folder>

`catacombs.py` also leaves a large `music.wav` beside the mp3: don't add it to the repository. The two model files are in github.com/thewh1teagle/kokoro-onnx/releases, tag model-files-v1.0. To move a moment in a film's music, change `t0` and `t1` of its section in `films.py`.

## Where the sounds come from

- Orchestra: Versilian Studios Chamber Orchestra 2, Community Edition (CC0).
- Choir and timpani: the MuseScore_General soundfont (MIT), by S. Christian Collins, from Fluid (R3) by Frank Wen.
- Speech: Kokoro-82M (Apache License 2.0). Synthetic voices, not recordings of people.
