// Export the current Git-eligible working source to a NEW directory. Does not
// stage/commit files or copy ignored signing keys, local properties or outputs.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
if (!process.argv[2])
  throw Error("Provide a new snapshot directory outside the frontend tree.");
const target = path.resolve(process.argv[2]);
if (
  target === root ||
  target.startsWith(root + path.sep) ||
  fs.existsSync(target)
)
  throw Error(
    "Use a new directory outside the frontend tree; existing paths are never replaced.",
  );
function git(args, input) {
  const result = spawnSync("git", args, {
    cwd: root,
    input,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (
    result.status !== 0 &&
    !(args[0] === "check-ignore" && result.status === 1)
  )
    throw Error("Unable to enumerate source through Git.");
  return result.stdout;
}
const files = [
  ...new Set(
    git(["ls-files", "--cached", "--others", "--exclude-standard", "-z"])
      .split("\0")
      .filter(Boolean),
  ),
];
const ignored = new Set(
  git(
    ["check-ignore", "--no-index", "--stdin", "-z"],
    files.join("\0") + "\0",
  ).split("\0"),
);
fs.mkdirSync(target, { recursive: true });
let count = 0;
for (const file of files) {
  if (ignored.has(file)) continue;
  const source = path.resolve(root, file);
  if (!source.startsWith(root + path.sep))
    throw Error("Unexpected source path.");
  if (!fs.existsSync(source) || !fs.lstatSync(source).isFile()) continue;
  const destination = path.join(target, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  count++;
}
console.log(
  `Exported ${count} source files. Dependencies, local signing inputs and generated outputs were not copied.`,
);
