// Where the line camera's line (js/lineboard.js) joins each history sketch (js/lessons/history-art.js).
//
// in:  the stroke the line becomes as it arrives (found by how its path starts), so the pencil carries
//      on from the line straight into the drawing;
// out: the point inside the drawing the line grows out of to carry on, and that point's layer
//      (back, mid or front: see layerOf in lineboard.js).
// Tuned by eye in the lab (line.html) and checked by crossings(): the line never runs over a caption.
// If a drawing's prims change, check these again.
export const HISTORY_JOINS = {
  rome_lands: { in: 'M 150 112', out: [252, 88, 'mid'] },      // in along the coast; out from the coast's far end
  rome_leaves: { in: 'M 150 112', out: [214, 44, 'mid'] },     // in along the coast; out from the empty pole's top
  longship: { in: 'M 44 72 C', out: [230, 58, 'front'] },      // in along the hull; out from the carved prow
  hastings: { in: 'M 10 132', out: [172, 30, 'mid'] },         // in along the hill; out from the flag's tip
  charter: { in: 'M 66 18', out: [202, 122, 'front'] },        // in along the sheet's top edge; out from the seal
};
