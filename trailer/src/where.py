"""Where everything is. Nothing in `work` is kept in the repository: README.md says how to fill it."""
import os
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
WORK = os.environ.get('TRAILER_WORK', os.path.join(REPO, 'trailer', 'work'))
OUT = f'{WORK}/out'            # what export/ writes out of the game
GLB = f'{WORK}/models'         # the models' .glb files, and people/ in it
FONTS = f'{WORK}/fonts'
TOWN = f'{WORK}/town.blend'
PLACES = f'{OUT}/places.json'
MAP = f'{REPO}/map'
TEX = f'{MAP}/public/tex'
REGULARS = f'{MAP}/src/world/regulars.js'
