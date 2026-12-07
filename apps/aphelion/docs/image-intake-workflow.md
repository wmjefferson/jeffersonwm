# Aphelion Image Intake and Sequencing

Use this procedure each time a new drawing dump arrives. It intentionally keeps
the comparison source outside the process: choose the current reference archive
when you begin, rather than relying on a fixed laptop path.

## Rules

- `00 - NEW` is the only normal intake folder.
- `99 - Other` is manually reviewed material and is never included in automated
  cleanup or sequencing.
- Compare by exact filename without regard to capitalization.
- Do not use a filesystem creation or modified date to determine whether an
  image is new.
- The history file is `.aphelion-rename-history.json`. It is the record of an
  image's original filename and its assigned sequence number.
- Always preview before an apply command. Record the counts before continuing.

## Regular Intake

1. Copy the full incoming dump into `00 - NEW`. Do not rename files first.
2. Choose the current curated reference archive. This should contain the set of
   original filenames that must not return to the library.
3. Preview an exact-filename comparison of `00 - NEW` against that archive.
   Confirm that the candidate deletion count is reasonable.

   ```powershell
   node scripts/prune-new-by-source.mjs --source "<reference-source>" --preview
   ```

4. Apply that comparison to remove matching names from `00 - NEW`.

   ```powershell
   node scripts/prune-new-by-source.mjs --source "<reference-source>" --apply
   ```

5. Preview the history comparison. It must consider a history entry only when
   its recorded sequenced target still exists in the active library.

   ```powershell
   npm run prune:new:history
   ```

6. Apply the history comparison. This removes any intake file whose original
   title already belongs to a currently sequenced image.

   ```powershell
   npm run prune:new:history:apply
   ```
7. Review what remains in `00 - NEW` manually. If a file should be kept out of
   the sequence, move it to `99 - Other` before staging. Do not delete it just
   because it does not fit a filename pattern.

## Stage a Batch

1. Count the remaining PNGs in `00 - NEW`.
2. Find the current last valid sequence number from the library and history.
   The first new number is one greater than that number.
3. If an older numbered folder contains files after a gap, move those late files
   into the same staging batch. Never leave a folder name claiming a range that
   it does not actually contain.
4. Set the staging folder name from the real future range:

   ```text
   NN - SSSSS-EEEEE
   ```

   `NN` is the next folder index, `SSSSS` is the first new number, and `EEEEE`
   is `SSSSS + number of PNGs in the staged batch - 1`.

5. Move, not copy, the reviewed intake files into that staging folder. This
   leaves `00 - NEW` empty and prevents accidental duplicate imports.
6. Keep the original filenames while staging. The only rename happens during the
   explicit sequencing step.

## Sequence a Staged Batch

1. Generate a preview that lists the staged folder, PNG count, first/last target
   number, and any filename collisions. Stop if the count or range is wrong.
2. Rename only that staged folder's image files using a temporary-name pass,
   then final names in ascending order:

   ```text
   SSSSS.png, SSSSS+1.png, ... EEEEE.png
   ```

3. Append one history entry per image. Each entry must retain the pre-sequence
   filename as `oldBasename`, record the new numbered file as `newBasename`, and
   record the assigned `sequenceNumber` and SHA-256 hash.
4. Do not change files already numbered in earlier validated folders.

## Validate After Every Batch

1. Confirm `00 - NEW` has no direct files.
2. Confirm the staging folder contains the expected number of PNGs and its
   range matches its folder name.
3. Confirm every sequence number from `00001` through the new final number is
   present with no gaps.
4. Confirm the history contains one current record for every sequence number in
   that range.
5. Only after the validation succeeds, update the application's image count and
   rebuild/publish Aphelion.

## Current Batch Status (November 1, 2026)

- Validated history and files: `00001-04506`.
- `05 - 04001-04506` is clean and contains 506 PNGs.
- `06 - 04507-05081` is staged but not yet renumbered.
- It contains 574 PNGs, which should ultimately occupy `04507-05080`.
- The folder also contains `Thumbs.db`; it is not an image and does not receive
  a sequence number.
