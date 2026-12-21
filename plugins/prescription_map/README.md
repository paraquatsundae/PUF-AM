# Prescription map pack

Draw variable-rate zones in a paddock (click points or paint, same modes as farm map highlights), assign rates with multi-select grouping, import GeoJSON or shapefiles, compare two reference maps (e.g. high biomass ∩ low yield), and export `.shp` / `.shx` / `.dbf` for John Deere upload.

Zone 1 of a hand-drawn map is the paddock remainder. Saved maps go in folder `Rx_maps`. Weed RX maps use folder `Weed_rx` and stay out of this library.

A trace underlay can hold several images. Stretch, move, and rotate the selected image on the map. Colour match and hue bands can turn patches into zones. **Save as reference layer** keeps a correctly placed image so it can be opened again.

## Owned data

Firestore: `farms/{farmId}/prescription_maps/{mapId}` — see `prescriptionMapFirestore.ts` and `firestore.rules` `isValidPrescriptionMap`. Optional `traceOverlay` holds the saved image URL, Storage path, opacity, and placement.

Storage: `farms/{farmId}/prescription_maps/{mapId}/overlay.jpg`.

## Core reuse

- Highlight paint / points geometry: `src/lib/highlightPaintStroke.ts`, `HighlightPaintLayer`, `HighlightDrawModeBar`
- Paddock boundaries: `useMapStore` blocks