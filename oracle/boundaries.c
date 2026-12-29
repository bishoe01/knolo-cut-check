#include <stdio.h>
#include <libavutil/timecode.h>

int main(void) {
    for (int fps = 30; fps <= 60; fps += 30) {
        AVRational rate = { fps * 1000, 1001 };
        AVTimecode clock, end;
        int flags = AV_TIMECODE_FLAG_DROPFRAME;
        if (av_timecode_init(&clock, rate, flags, 0, NULL) < 0) return 1;

        // The previous minute's final label always exists. Let FFmpeg
        // choose the first legal label of the next minute.
        for (int minute = 0; minute <= 1440; ++minute) {
            int boundary = 0;
            if (minute > 0) {
                int previous = minute - 1;
                if (av_timecode_init_from_components(&end, rate, flags,
                        previous / 60, previous % 60, 59, fps - 1, NULL) < 0) return 1;
                boundary = end.start + 1;
            }
            int first = minute == 0 ? 0 : boundary - 8;
            int limit = minute == 1440 ? boundary : boundary + 8;
            for (int frame = first; frame < limit; ++frame) {
                char label[AV_TIMECODE_STR_SIZE];
                av_timecode_make_string(&clock, label, frame);
                printf("%d/%d %d %s\n", rate.num, rate.den, frame, label);
            }
        }
    }
    return ferror(stdout) ? 1 : 0;
}
