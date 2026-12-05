import { lstatSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

export function requireNewOutput(path) {
  if (lstatSync(path, { throwIfNoEntry: false })) throw Error("Use a new output path");
}

// Build in a sibling folder so the final move stays on the same filesystem.
export function buildOutput(path, build) {
  const requested = resolve(path);
  requireNewOutput(requested);
  mkdirSync(dirname(requested), { recursive: true });
  const parent = realpathSync(dirname(requested));
  const destination = join(parent, basename(requested));
  const prefix = ".presentation-architect-";
  const stage = mkdtempSync(join(parent, prefix));
  try {
    const result = build(stage);
    requireNewOutput(destination);
    renameSync(stage, destination);
    return result;
  } catch (error) {
    // The build may delete only the unique staging directory it just created.
    if (dirname(stage) === parent && basename(stage).startsWith(prefix)) {
      try {
        rmSync(stage, { recursive: true, force: true });
      } catch (cleanup) {
        throw new Error(error.message + " (could not remove temporary output: " + cleanup.message + ")", { cause: error });
      }
    }
    throw error;
  }
}
