# Final engineering setup publication

This local post-publication receipt records the exact already-tested draft revision. The published checklist links to the PR's current required check.

The final authorized publication is [draft PR #32](https://github.com/Freeman-md/freemancodz-v4/pull/32) at head `4d0bdd6029bf2062f475cfbf8d420987d9896096`, base `f6ea50c13fbf245d4f0403c697c98f27cbd4f3f5` and tested merge `3695057bc649ff2467059fab79b99148475ff93e`. The final publication changes ten reviewed documentation/AGENTS paths from the restored trial tree. Staged manifest SHA-256 `8520bd873c11e7bcc5973e6049ee903296bf13821883b8274ae4f86565afdd54`. The publication checkout is clean. Its committed constants blob is the original `dba8b3c542fdbbc50b238ae2bb34f4fcf67e1e77`; the live owner edit retains `e9e2e1fc3bf6d4055a0ee13547624aca7e785f3b`.

[Run 43449787473](https://github.com/Freeman-md/freemancodz-v4/actions/runs/43449787473) and [required job 131968622231](https://github.com/Freeman-md/freemancodz-v4/actions/runs/43449787473/job/131968622231) completed successfully on Linux x64, Node 22.17.0. The artifact records all 16 quality stages, 39 unit, 48 tooling and 65 database/integration tests with zero failures or skips, 23 migration SQL replays, production webpack build and verified fixture cleanup. The job's matching evidence step passed. The artifact records the tested merge SHA and a 290-file digest `efdd891e3a4f2b6c690469ffe11be36c5e2f54c71f66ffd58a31ed375c8a0a95`.

The GitHub commit API returned the recorded base and head as the test merge's two parents. The test-merge tree `68893956e7663c5bbf07398bc88c9800ec2c44a0` equals the reviewed publication head tree.

- Downloaded `/private/tmp/freemancodz-approved-publication.2svGXT/hosted-final/quality.json` SHA-256 `f823dde7ba4f32acc82d7ed03bd03d5cc216adf999a486eea3895bd65df52d4c`.
- Live PR metadata showed draft, unmerged, current required `Engineering quality` SUCCESS and merge state `clean`. Effective main rules matched the [approved hosted trial](hosted-quality-trial.md).
- GitHub deployment `7768707844` reported exact-revision Preview success. No Preview smoke or live-provider check was performed. [Final Vercel Preview](https://freemancodz-v4-fv62o1a3w-freemanmds-projects.vercel.app)

The [corrected local acceptance receipt](task-14-correction.md) records the nine browser cases for its original candidate. The last publication changed documentation only. Comparing the 244 safe application, Prisma, public, browser/integration and build/package paths defined in [Task 14](../../GATE_VALIDATION.md) found identical content in both manifests. The browser results remain bounded to that exercised behavior. The final Actions result matches the final hosted snapshot. Main-push execution, live provider/release evidence and the separate owner merge decision retain their own scope.

## Independent handoff

Reviewer `/root/setup_review` returned **PASS** for the exact published head. The reviewer fetched original hosted job metadata and logs, recomputed all 290 input hashes and the aggregate digest, verified the ten-file publication scope and compared all 244 acceptance-relevant inputs. The reviewer also checked the live draft, required status, test-merge parents and tree, successful Preview and unchanged main. All 16 task verdicts are recorded in the [setup checklist](../../ENGINEERING_SETUP_STATUS.md). The reviewed draft is ready for owner handoff. Default-branch adoption and production release remain separate owner decisions.
