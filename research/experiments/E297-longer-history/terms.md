# E297 · Longer player histories

2026-12-30. [Official Lichess database](https://database.lichess.org/)
rechecked before acquisition. Game exports remain released under CC0,
including research reuse. Same registered June 2026 standard export
as D016 under lichess-standard-2026-summer. No additional sources.

To obtain repeat players with six eligible games, take 144 complete
contiguous frames beginning at the first header at or beyond 76.129%
of the archive. New window beyond D016. Reject any overlap with
registered prefixes. Pilot one frame. Estimated 648 MiB, maximum
1,152 MiB plus 8 MiB first probe and up to 143 short header probes.
Use exact HTTPS ranges, compressed and decoded hashes and guarded
receipts. Retain the local frame cache. No replacement windows.
Exclude all games and accounts through D016. Development only,
no production changes or external communication.

## 2026-12-30 · Before enrollment

The range guard stopped at frame 8, the previously registered
76.25% source frame. Keep the same 144-frame window. Exclude that
one frame entirely by exact source offset, length and registered
hash, without fetching or decoding it or adding a replacement.
143 fresh frames remain. The first seven cached frames are
reverified. No game selection or measurements preceded this change.
