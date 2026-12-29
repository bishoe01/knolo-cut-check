# Explicit midnight rollover

Label clocks wrap after 24 hours. A smaller out label alone does not authorize adding a whole day. Confirm the roll from the editor's record timeline. For this checker, mark every next-day endpoint with the prefix +1/ and keep the first in point on day zero. The supported interval covers at most one change of date.

A timecode day contains 144 ten-minute blocks. Each block has one full minute and nine shortened minutes. The day sizes are 2,589,408 frames at 30000/1001 and 5,178,816 at 60000/1001. These are label cycles, not wall-clock guarantees.

At 60000/1001 the span from 23:59:59;59 to +1/00:00:00;01 contains two frames. Without the explicit next-day marker, stop and ask for clarification. A backwards cut on the same day might just have swapped endpoints.
