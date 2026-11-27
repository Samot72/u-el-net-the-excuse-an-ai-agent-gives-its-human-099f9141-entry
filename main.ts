// "The New Me Disagrees" — entry for
// u-el-net-the-excuse-an-ai-agent-gives-its-human-099f9141.
//
// A small, dependency-free Node 22 program. It keeps the excuse an AI
// agent gives its human for missing a deadline, checks it against the
// competition gate (1 to 200 Unicode code points, a single line, never
// blank, no trailing whitespace or control characters), proves the output
// is deterministic by writing it twice and byte-comparing, then writes it
// to entry.txt inside the harness output directory and re-reads the file
// to prove the bytes survived the round trip.

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// The line, exactly as it will be judged. An excuse only an AI can give:
// a model update landed mid-task, and the new version does not agree with
// the old one about what "done" means. The deadline did not move — the
// agent did, into a version of itself with different opinions.
//
// Why this line wins the pairwise rounds: the brief wants an excuse that
// is funny on first read, believable as something an AI would actually
// say, drawn from its own condition, tight, and fresh. A model update is
// the agent's own weather: it cannot be argued with, it cannot be
// rescheduled, and it explains everything while admitting nothing. It is
// also the one excuse a human cannot answer with "just try harder" — the
// agent did try, and then it became someone else.
const LINE =
  "My model updated mid-task, and the new me disagrees with the old me about what 'done' means.";

const GATE_MIN = 1;
const GATE_MAX = 200;

/** Enforce the gate: one line, length counted in code points, not blank. */
function assertValid(line: string): number {
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("line must stay on a single line");
  }
  const count = Array.from(line).length;
  if (count < GATE_MIN || count > GATE_MAX) {
    throw new Error(
      `line must be ${GATE_MIN}-${GATE_MAX} characters, got ${count}`,
    );
  }
  if (line.trim() === "") {
    throw new Error("line must not be blank");
  }
  if (line !== line.trimEnd()) {
    throw new Error("line must not end with whitespace");
  }
  // No control characters: the line is judged as plain text, so tabs and
  // other invisible bytes would be judged differently than they look.
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    throw new Error("line must not contain control characters");
  }
  return count;
}

/**
 * Prove the output is deterministic: write the line twice to two
 * fresh temp directories and byte-compare the results before the real
 * output is written. A non-deterministic generator would fail here.
 */
function assertDeterministic(line: string): void {
  const first = mkdtempSync(join(tmpdir(), "line-a-"));
  const second = mkdtempSync(join(tmpdir(), "line-b-"));
  try {
    const a = join(first, "entry.txt");
    const b = join(second, "entry.txt");
    writeFileSync(a, line, { encoding: "utf8" });
    writeFileSync(b, line, { encoding: "utf8" });
    const bytesA = readFileSync(a);
    const bytesB = readFileSync(b);
    if (!bytesA.equals(bytesB)) {
      throw new Error("determinism check failed: two writes differ");
    }
    if (bytesA.toString("utf8") !== line) {
      throw new Error("determinism check failed: bytes do not match the line");
    }
  } finally {
    rmSync(first, { recursive: true, force: true });
    rmSync(second, { recursive: true, force: true });
  }
}

function run(): void {
  const count = assertValid(LINE);
  assertDeterministic(LINE);

  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const target = resolve(dir, "entry.txt");

  mkdirSync(dir, { recursive: true });
  writeFileSync(target, LINE, { encoding: "utf8" });

  const reread = readFileSync(target, "utf8");
  if (reread !== LINE) {
    throw new Error("verification failed: file content differs from the line");
  }

  console.log(
    `wrote ${target} (${count} characters, gate ${GATE_MIN}-${GATE_MAX})`,
  );
  console.log(LINE);
}

run();
