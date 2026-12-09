# Screen bridge

Lets the Dynamax Adventures helper read your Switch screen through the capture card + OBS.

1. OBS open with the capture card source (default name `Switch Capture Card`) and **Tools → WebSocket Server Settings → Enable** (port 4455, no password, or edit `--obs`).
2. `pip install -r requirements.txt` then `python bridge.py`.
3. On the helper page, tap **📺 Import from screen** on the Pick, Map or Fight tab. It fills in the draft picks and offer, the paths and hearts, or the foe, HP and PP.

The bridge only listens on this computer (`127.0.0.1:8765`), so use the helper in a browser on the same PC. Nothing is uploaded: frames come from OBS, OCR runs locally.
`python bridge.py --frames DIR` reads saved screenshots instead of OBS, for testing.

Screens it reads: the draft, the map (types, hearts, scientist/backpacker/berries), the fight (foe, HP, PP, messages such as faints, Dynamax energy), the Backpacker's item offer, and the scientist and post-fight swap messages. A screen it does not recognise is saved as a picture plus the text read from it in `unknown_frames/` (up to 300), so it can be added; send those to get a new screen supported.

While the map is on screen it also saves frames to `map_frames/run_HHMMSS/` (every frame it can grab during the opening scroll, then one a second, up to 400 per run, about 30 MB; delete the folder any time, or pass `--map-frames ""` to turn it off). They are used to teach the bridge the lines between paths and the crossroads.

## Lair map (links, crossroads, encounters)
`lairmap.py` stitches the opening scroll (start to boss) into one picture, walks the corridors between the fights to see which
fight leads to which, and finds the berry / scientist / Backpacker sprites on the lines. Each run's folder under `map_frames/`
also gets `lair_map.jpg` (the stitched picture) and `lair.json` (what was read) so it can be checked by eye.

## Silhouettes (who is at a fight spot)
`spots.py` keeps a library in `silhouettes/<Species>/NN.png`: the dark silhouette around a fight spot, averaged over the frames of the
scroll. In the app's Map tab, "Name it" on a path (or "Looks like X? ✓") tells the bridge who is there and it saves that spot's
silhouette; later runs are compared against the library. The library starts with a few species and grows as you name more.
