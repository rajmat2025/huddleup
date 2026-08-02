# Photos and Memories

## Principles

- private by default,
- event- and album-centered,
- direct authorized upload,
- database metadata is authoritative,
- bounded size and duration,
- thumbnail generation,
- clear processing states,
- quota enforcement.

## Upload lifecycle

1. Client selects media.
2. Basic local validation.
3. Server authorizes and allocates path.
4. Client uploads to private storage.
5. Server verifies and finalizes metadata.
6. Background processing creates derivatives.
7. Album updates through realtime.
8. Notifications are batched.

## Privacy

- no permanent public URLs,
- short-lived signed access,
- remove unnecessary EXIF exposure,
- people tagging requires consent,
- face recognition excluded from MVP.
