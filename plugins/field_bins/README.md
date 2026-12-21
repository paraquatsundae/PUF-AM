# Field bins pack

Field-menu pack. Place a field-bin pin, tip grain in from a chaser, load a truck, and read the silos. The map, Chaser, Truck, Bins, and Loads tabs are this pack.

`settings/field_bins` holds vehicles, per-pin capacity, and the paddock a bin is **filling from** now. Each trip is `field_bin_movements/{id}`. Changing Filling from does not rewrite loads already recorded. Loads is the diary: edit a truck or chaser load, or take the whole load off the record. Bin and vehicle tonnes are replayed from those movements. Delete wipes the settings doc and the movements. The pin stays.

Drag a bin that is already on the map to set its point. Unpin keeps the name and the stock so it can be placed again.

Tonnes and moisture arithmetic is `shared/farm/fieldBinStock.ts` so the map card can show fill without core importing this folder. See `Plans/FIELD_BINS_PLUGIN.md`.
