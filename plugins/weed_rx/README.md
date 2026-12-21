# Weed RX pack

Turns a folder of geotagged drone stills into a spot prescription. Each detected weed is one zone. An adjustable list of ground-area bands sets the rate. The paddock-wide blanket rate defaults to 0, with weeds cut out. Saved maps use folder `Weed_rx` and stay out of the hand-drawn Prescription maps library. The Crop menu lists Weed RX under Prescription maps.

Photos are assessed one at a time, not stitched. A JPEG or PNG with GPS is placed from that location. Photos without GPS are skipped.

Photos are not stitched. `assess` opens one JPEG at a time, writes `photos/<name>.json` with that frame’s GPS and weeds, and can be stopped and started again. `build` reads those records and writes the GeoJSON for this page. The page applies the size bands and saves the spot prescription.

```bash
python3 scripts/weed_rx/weed_rx.py assess --photos ./flight --out ./flight-assessed
python3 scripts/weed_rx/weed_rx.py build --assessed ./flight-assessed --out weeds.geojson
```

Altitude comes from each photo (DJI relative altitude, else GPS altitude) unless you pass `--altitude-m` to `assess`.
