# Evidence-driven system evolution

Treat the work and the system as separate decision scopes. Fix the deliverable first. Capture the observed symptom, asset and application version, source plan, PowerPoint render or playback evidence, and user feedback if available. Attribute the symptom to the content, design choice, implementation, or workflow; test the likely cause before changing durable guidance.

For a repeatable defect, freeze the prior source and test catalog in version control. Create the candidate in an isolated branch or worktree and write its hypothesis, intended effect, protected behavior, and rejection criteria. Compare the same inputs under the same rendering conditions. Include a control where the old behavior works and another scenario or variation that exercises the cause. Check both improvements and new defects.

The reference experiment compares a fixed three-column summary against a width-sensitive choice of columns or rows. Measurements come from PowerPoint's TextRange bounds. Protection covers planned inputs, slide text, native animation, chart series and chart workbooks. Human review separately checks fit, hierarchy, and motion.

```powershell
node --test ./expert/core.test.mjs
node ./expert/suite.mjs ./candidate-out ./.venv/Scripts/python.exe
./.venv/Scripts/python.exe ./expert/compare.py ./baseline-out ./candidate-out ./regression.json
```

`compare.py` is specific to the summary-overflow experiment. Run the baseline from its tagged source separately and provide the same brief fixtures and application version. Choose a metric matched to the symptom for later experiments.

Record baseline and candidate revisions, metric deltas, controls, remaining ambiguities, and the keep or revert decision. Publish a stable release only when the evidence and authorization support promotion. On regression, restore the baseline source from its tag in a fresh checkout, rerun the matching suite, and retain the candidate record. Use conditional knowledge for context-bound successes and preserve explicit project-level user preferences with their scope. Recurrence on three fixtures measures performance on those fixtures; broader improvement needs new delegated work and new observations.
