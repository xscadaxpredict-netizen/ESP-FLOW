// Regression test: generate C++ using the NEW modular generator via tsx
// Compares against baseline, normalizing whitespace since we improved formatting
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const expectedPath = path.join(__dirname, 'expected_output.cpp');
const outputDir = path.join(__dirname, 'regression_output');

// Clean output dir
if (fs.existsSync(outputDir)) {
  fs.rmSync(outputDir, { recursive: true });
}

function inputPath() {
  return path.join(__dirname, 'snapshot_input.json').replace(/\\/g, '/');
}

const runnerPath = path.join(__dirname, '_runner.ts');
fs.writeFileSync(runnerPath, `
import { CodeGenerator } from '../src/generator/Generator';
import * as fs from 'fs';

const ir = JSON.parse(fs.readFileSync('${inputPath()}', 'utf8'));
CodeGenerator.generate(ir, '${outputDir.replace(/\\/g, '/')}').then(outPath => {
  console.log('Generated:', outPath);
});
`);

try {
  execSync(`npx tsx "${runnerPath}"`, {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
  });
} catch (e) {
  console.error('Generator failed to run!');
  process.exit(1);
}

// Now compare
const newOutputPath = path.join(outputDir, 'main.cpp');
if (!fs.existsSync(newOutputPath)) {
  console.error('No output file generated!');
  process.exit(1);
}

const expectedOutput = fs.readFileSync(expectedPath, 'utf8');
const newOutput = fs.readFileSync(newOutputPath, 'utf8');

// Semantic normalization: collapse whitespace, remove empty lines, strip comments-only lines
function semanticNormalize(str) {
  return str
    .split('\n')
    .map(l => l.trim())                         // strip all leading/trailing whitespace
    .filter(l => l.length > 0)                  // remove empty lines
    .filter(l => !l.match(/^\/\/ ---.*---$/))   // remove section headers like "// --- Digital Inputs ---"
    .filter(l => !l.match(/^\/\/ ── Step/))     // remove step comments like "// ── Step 1: ..."
    .join('\n');
}

const normalizedExpected = semanticNormalize(expectedOutput);
const normalizedNew = semanticNormalize(newOutput);

if (normalizedExpected === normalizedNew) {
  console.log('\n✅ REGRESSION TEST PASSED! Generated C++ is semantically identical.');
  console.log('   (Only cosmetic whitespace/comment formatting may differ)');
} else {
  console.log('\n❌ REGRESSION TEST FAILED! Semantic differences detected.');
  console.log('\n--- Differences ---');
  const expLines = normalizedExpected.split('\n');
  const newLines = normalizedNew.split('\n');
  const maxLen = Math.max(expLines.length, newLines.length);
  let diffCount = 0;
  for (let i = 0; i < maxLen; i++) {
    if (expLines[i] !== newLines[i]) {
      console.log(`Line ${i + 1}:`);
      console.log(`  EXPECTED: ${expLines[i] || '<missing>'}`);
      console.log(`  GOT:      ${newLines[i] || '<missing>'}`);
      diffCount++;
      if (diffCount > 20) {
        console.log('  ... (truncated)');
        break;
      }
    }
  }
  console.log(`\nTotal differing lines: ${diffCount}`);
}

// Cleanup
try { fs.unlinkSync(runnerPath); } catch(e) {}
