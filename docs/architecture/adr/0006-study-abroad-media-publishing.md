# ADR-0006 — Replace the published Study Abroad media in Vercel Blob

**ACCEPTED** · v1 · recorded and approved 2026-12-03

Architecture impact is **NEW/REVISED ADR REQUIRED**. This decision replaces the versioned media selection rule in [ADR-0004](0004-study-abroad-uuid-access.md). Apply ADR-0004's UUID access, private playback, and unavailable-state rules. ARC-003/004/005/006/008/009/015/016 and STD-015/018/024 apply.

## Problem and decision

The Study Abroad service currently reads a version from source code. Every media replacement therefore requires a code release and PR.

Serve the private MP4 and WebVTT from `study-abroad/current/walkthrough.mp4` and `study-abroad/current/captions.vtt` in the existing Vercel Blob store. Issue the existing short-lived signed playback URLs with `useCache: false` so a new page load reads the current contents. The invite gate runs before issuing these URLs. Numbered folders contain archived cuts. [Vercel consistent reads](https://vercel.com/changelog/vercel-blob-now-supports-consistent-reads-on-private-storage)

Retaining a version in code keeps media distribution tied to Git. A fixed slot matches the owner's replacement flow and requires no new service or configuration. Fresh private reads go to the Blob origin. Replacing an MP4 and VTT involves two writes, so upload the matching pair together and verify it after both writes complete.

## Publishing and rollback

1. Keep a copy of the outgoing cut and its captions in an archive folder. Use the existing numbered folders for published cuts.
2. Overwrite `walkthrough.mp4` in `study-abroad/current/`. Replace `captions.vtt` with the matching track when captions change. Keep the established filenames.
3. Reopen the same invite and play the updated cut. To restore an earlier cut, overwrite the current files with the selected archived pair and reopen the invite.

For the one-time cutover, test replacing the fixed slot on the exact Preview deployment while production still reads v7 from its archived path. Put the approved v7 pair in the fixed slot and check it in Preview before merging. Verify the same invite, caption track, and booking handoff in production after deployment.

## Owner direction and verification

On 2026-12-03 the owner directed that the video “should always live in the same folder whereby the site just gets the new video straight away” and asked for the one-time PR and merge. This brief covers the asset selection and fresh read behavior, archive and restore workflow, and cutover using the already published cut.

Independent brief review passed against draft SHA-256 `5c01f4916043e9cac23be9b31f381141ba79858f9afcd203b51747a42d6eac8f`. The owner's instruction approves this bounded publishing change and authorizes the one-time PR and merge. The executor confirmed that the installed Blob SDK supports fresh signed private reads and that the invite route renders on request. Implementation evidence belongs in the release PR.
