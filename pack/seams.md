# Adjacent cuts and missing frames

Check a single ordered record track with no intentional gaps or transitions. Preserve input order. For each neighboring pair, subtract the preceding exclusive out index from the next in index. Zero means the seam is continuous. A positive delta is a gap. A negative delta means the next cut starts too early. Report the signed displacement, even when a cut is nested. It need not be the length of the intersection.

At 30000/1001, an out point of 00:01:00;02 followed by an in point of 00:01:00;03 leaves exactly one frame uncovered. At 00:01:00;02 on both sides there is no gap. Do not slide the sequence to make it fit. Ask the editor whether a gap or transition was intentional before altering an edit.
