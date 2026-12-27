// Balanced brackets checker.
//
// Reads the single /input/<id>.in file (MAKEFUN_INPUT_DIR overrides the
// directory for local grading) and writes /output/<id>.out with one
// lowercase "true" or "false" plus LF per input line.
//
// A line ends only at an LF byte; every other byte (including the bytes of
// multi-byte UTF-8 characters, NUL, BOM, VT, FF and Unicode separators)
// is ordinary line content. Only the six ASCII bracket bytes count,
// wherever they stand. A line is balanced when its brackets nest properly:
// each closer matches the most recent still-open opener of the same kind.
//
// The scan is a single pass over the raw input bytes with an explicit
// stack array, so arbitrarily deep nesting needs no recursion and the
// whole 12 MB / 500k-line worst case finishes in well under a second.
// Output verdicts are collected and written in one write at the end.

const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = fs.readdirSync(inputDir);
let inputName = null;
for (const name of names) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
}
if (inputName === null) {
  throw new Error("no .in file in input directory");
}
const id = inputName.slice(0, -3);
const data = fs.readFileSync(path.join(inputDir, inputName));

// Byte codes: LF 10, ( 40, ) 41, [ 91, ] 93, { 123, } 125.
// For a closer, the opener it needs is 40 for ), 91 for ], 123 for }.
const stack = [];
const out = [];
let bad = false;

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    // End of a line: balanced iff nothing went wrong and nothing is open.
    out.push(!bad && stack.length === 0 ? "true\n" : "false\n");
    stack.length = 0;
    bad = false;
  } else if (b === 40 || b === 91 || b === 123) {
    stack.push(b);
  } else if (b === 41 || b === 93 || b === 125) {
    const need = b === 41 ? 40 : b === 93 ? 91 : 123;
    if (stack.length > 0 && stack[stack.length - 1] === need) {
      stack.pop();
    } else {
      // A closer with nothing matching open: the line is unbalanced.
      // Keep scanning to the LF so later lines stay aligned; the stack
      // state no longer matters for this line's verdict.
      bad = true;
    }
  }
  // Every other byte is ignored entirely.
}

// Spec input always ends with a trailing LF, so each line already emitted
// its verdict above. If bytes remain after the last LF (or the file has
// no LF at all), they form one final line; an empty file yields no lines.
if (data.length > 0 && data[data.length - 1] !== 10) {
  out.push(!bad && stack.length === 0 ? "true\n" : "false\n");
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), out.join(""));
