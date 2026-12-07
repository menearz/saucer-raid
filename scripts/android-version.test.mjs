import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");

function gradleVersion(gradle) {
  const codes = [...gradle.matchAll(/^\s*versionCode\s+(\d+)\s*$/gm)];
  const names = [...gradle.matchAll(/^\s*versionName\s+"([^"]+)"\s*$/gm)];
  assert.equal(codes.length, 1, "android/app/build.gradle should declare one versionCode");
  assert.equal(names.length, 1, "android/app/build.gradle should declare one versionName");
  return { versionCode: Number(codes[0][1]), versionName: names[0][1] };
}

function versionRows(markdown) {
  const lines = markdown.split(/\r?\n/);
  const header = lines.findIndex((line) =>
    /^\|\s*versionCode\s*\|\s*versionName\s*\|\s*source commit\s*\|\s*JS bundle\s*\|\s*Play status\s*\|$/.test(
      line.trim(),
    ),
  );
  assert.ok(header >= 0, "android/VERSIONS.md is missing the version table header");
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) break;
    const cells = trimmed
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    assert.equal(cells.length, 5, `version row should have 5 cells: ${trimmed}`);
    const versionCode = Number(cells[0]);
    assert.ok(Number.isInteger(versionCode), `versionCode is not an integer: ${cells[0]}`);
    rows.push({
      versionCode,
      versionName: cells[1],
      sourceCommit: cells[2],
      jsBundle: cells[3],
      playStatus: cells[4],
    });
  }
  assert.ok(rows.length > 0, "android/VERSIONS.md has no version rows");
  return rows;
}

test("Play versionCode is above the closed-testing build and matches VERSIONS.md", () => {
  const { versionCode, versionName } = gradleVersion(read("android/app/build.gradle"));
  assert.ok(
    versionCode > 9,
    `versionCode ${versionCode} must be greater than closed-testing versionCode 9`,
  );

  const rows = versionRows(read("android/VERSIONS.md"));
  for (let i = 1; i < rows.length; i++) {
    assert.ok(
      rows[i].versionCode > rows[i - 1].versionCode,
      `versionCode ${rows[i].versionCode} does not follow ${rows[i - 1].versionCode}`,
    );
  }

  const newest = rows[rows.length - 1];
  assert.equal(versionCode, newest.versionCode);
  assert.equal(versionName, newest.versionName);
});
