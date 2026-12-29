# Optional FFmpeg cross-check

Run `node oracle/check.mjs` from the project root with a C11 compiler (`cc`)
and FFmpeg's libavutil headers and library available. On Apple Silicon with
Homebrew, run `FFMPEG_PREFIX=/opt/homebrew/opt/ffmpeg node oracle/check.mjs`.
The script builds a temporary helper under this directory and removes it on exit.

For 30000/1001 and 60000/1001 drop-frame, FFmpeg locates each minute's
last frame and formats the eight frames on either side of each boundary.
At midnight the sample stays inside the same timecode day. The script checks
both JS conversions against these 46,080 frame/label pairs, including every
tenth minute. It separately checks that JS rejects all 7,776 labels skipped
by FFmpeg's formatter.
