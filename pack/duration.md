# Exclusive duration and frame counts

For every edit use [in, out). Include the frame at in and exclude the frame at out. If the editor reports the last included frame, first advance by one valid frame. Require a strictly positive span.

Compute an integer index from each label. Let M be total elapsed minutes, N the nominal rate (30 or 60), and D the skip count (2 or 4). The zero-based index is (60 × M + seconds) × N + FF − D × (M − floor(M / 10)). Subtract the in index from the out index, including any explicitly marked day. Compare this span with the declared frames. Keep both values when they disagree.

At 30000/1001, [00:00:59;28, 00:01:00;03) contains exactly three frames numbered 1798, 1799 and 1800. Subtracting the displayed fields as if every minute were full gives five. Do not convert through rounded milliseconds.
