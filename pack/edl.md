# Straight video edits and reel durations

For a simple CMX-style handoff, confirm the source and record clocks share one drop-frame rate and each clip runs at normal speed. Read just one record track, one video cut per event. Require the FCM: DROP FRAME header. In this adapter only, the explicit header lets a colon before the frame number stand for a semicolon. Never use that shortcut for an unmarked list.

Each row has an event number, reel, V, C, source in, source out, record in and record out. Derive the expected count from the source interval. Compare it with the record interval and check continuity between record cuts. Source reels can start anywhere. Identify a finding by the event's one-based position in the file, independent of its printed event number.

Stop on retimes, audio rows, transitions and unsupported layouts. Use explicit JSON day markers for overnight material. A title or comment can carry private project details. Keep the list local and share only the public rule receipt.
