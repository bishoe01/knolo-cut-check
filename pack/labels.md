# Skipped labels at minute boundaries

Use the editor's declared drop-frame rate and the exact HH:MM:SS;FF notation. In JSON, a colon before FF is ambiguous and must be rejected. Never infer a rate from the semicolon. Reject fields outside 00–23 hours, 00–59 minutes and seconds, or the nominal frame range.

At 30000/1001, each second has 30 label slots. At the start of a minute that is not a multiple of ten, skip ;00 and ;01. At 60000/1001, use 60 slots and skip ;00 through ;03. In this pack each frame gets one number, with no field flags. Never round a skipped input to the next valid frame without asking the editor.

At the first boundary, 00:00:59;29 and 00:01:00;02 are consecutive frames at 30000/1001. At the tenth boundary, 00:09:59;29 leads directly to 00:10:00;00. No video frame disappears at either transition.
