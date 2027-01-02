# The way into the Food Fight: the film

55.2 seconds, 1,656 pictures, 30 a second, 2560 x 1440. From the counter of Newent Kebab House, through the wall and five metres of flesh, out of the static and into the Food Fight, to the seat where the game begins. The shop, the wall and the tunnel look as they do in the game, and real; from the moment you break through the static everything is drawn, like an animated film.

## Rendering it

Needs Blender 5.3 and a graphics card. Three files in one folder: `food-fight-entrance.blend` (everything packed), `food-fight-entrance.npz` (every movement) and `render.py`. If they come in pieces (`.part00` and so on), join them in order first and check them against `SHA256SUMS`.

    blender -b food-fight-entrance.blend -P render.py -- --test      # 22 stills from every scene, into test/
    blender -b food-fight-entrance.blend -P render.py -- --width 2560   # all of it, into pictures/0000.png to 1655.png

Pictures that are there already are skipped, so it can be stopped and started. `--from` and `--to` do a part, `--frames 10,20` single ones, `--out` another folder. It prints one line a picture and `FINISHED` at the end. Then join them with the sound, which is exactly as long:

    ffmpeg -framerate 30 -i pictures/%04d.png -i food-fight-entrance.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k food-fight-entrance.mp4

## Shot by shot

| Seconds | What |
|---|---|
| 0 | The counter, you from behind. "Ahhh, a contender! We have been expecting you." |
| 3.5 | The man, close |
| 5.4 | "Look to your right, my friend. To the wall." He points, and you are seen past his arm |
| 10.3 | You turn your head |
| 11.4 | The wall: nothing on it |
| 12.1 | The blade comes through |
| 13.2 | It cuts down to the floor |
| 17 | The wall breathes |
| 18.5 | It tears open, and what was behind it falls out |
| 20.9 | The flood, from the floor |
| 23.6 | "Go on. They are hungry." |
| 26.3 | You walk in. Eyes at 29.6. The static gives at 34.4 |
| 37 | Through: the hall, all the way round, drawn |
| 40.2 | The crowd on the balcony |
| 41.4 | Bad Horse, Liver Lips, The Event, Blobber, 0.8 seconds each |
| 44.6 | The Forsaken, laughing. "Hey gang, please welcome DJ T-Rex!" begins at 43.75 |
| 46.2 | DJ T-Rex; lights down, his track begins at 47.2, and every cut after it is on a beat |
| 53.7 | Down from the booth to where you stand when the game begins |

## Making it again

The film is played by the game's own code (`map/src/foodfight/film.js`, shots and times in `film-cut.js`) and written down for Blender.

    python people.py work/people                                       # the two people of the shop, with finer pictures
    (cd ../../map && npx vite --port 4175)                            # in another window
    node record.cjs http://localhost:4175 work/record work/people      # every shape and movement (20 seconds)
    python build.py work/record work/film                              # Python with bpy 5.3
    python sound.py work/record/record.json work/film/food-fight-entrance.wav ../../map

The three lines of the shop in this film are the recordings of version 2.1 (commit 9441fc3): his mouth in the pictures was made for them, and the longer ones of 2.3 don't fit it. For `sound.py`, put those three (`no`, `wall`, `go`) in the folder of sounds it is given. Of the pictures' record it needs only `AT`, `FRAMES` and the camera's `steps`, which `film-cut.js` gives by itself.

The font of the name cards is Inter (Open Font Licence), turned into shapes.
