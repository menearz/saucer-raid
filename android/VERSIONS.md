# Android Play versions

Package `com.saucerraid.alienattacksaucer`. Closed testing / Alpha was read on 2026-12-07: **1.2.6 / versionCode 9** is Available to selected testers (released Oct 14 2026). Production was not accessible. JS bundle names are the wrapped `assets/public/assets/index-*.js` files from the local signed AABs inspected the same day. Source commits are `unknown` where those notes do not name the commit the wrap was built from.

Every Play build is wrapped from a committed main SHA, that SHA is recorded here, and versionCode only goes up.

| versionCode | versionName | source commit | JS bundle | Play status |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | unknown | index-B2klSCd-.js | Uploaded. Closed testing release, later Replaced. |
| 2 | 1.1.0 | unknown | index-GYsBxEj8.js | Uploaded. Closed testing release, later Replaced. |
| 3 | 1.2.0 | unknown | index-WieBv2UH.js | Uploaded. Closed testing release, later Replaced. |
| 4 | 1.2.1 | unknown | index-D7rXKr8Y.js | Uploaded. Closed testing release, later Replaced. |
| 5 | 1.2.2 | unknown | index-DHn6rEkc.js | Uploaded. Closed testing release, later Replaced. |
| 6 | 1.2.3 | unknown | index-CV3jvba7.js | Uploaded Sep 30 2026, never released. |
| 7 | 1.2.4 | unknown | index-CV3jvba7.js | Uploaded. Closed testing release, later Replaced. |
| 8 | 1.2.5 | unknown | index-FpzCRg7I.js | Never uploaded. |
| 9 | 1.2.6 | d0bf9190669882af5dc54763cc5e6eee6d80c8fe | index-DdBif5tT.js | Current closed testing. Available to selected testers, released Oct 14 2026. |
| 10 | 1.2.7 | TBD: the merged main SHA Relay wraps from | not wrapped yet | Next Play build. Not uploaded. |

vc6 and vc7 wrap the same JS bundle (`index-CV3jvba7.js`). A 2026-10-01 GO named tip `28d372c` for the vc8 wrap; the notes do not record that the built AAB came from that commit, so its source cell stays `unknown`. Commit `1e7546f` is the last time `android/app/build.gradle` itself was set to versionCode 3 / 1.2.0; it is not recorded as the vc3 wrap SHA.
