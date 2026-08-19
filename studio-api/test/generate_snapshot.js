// Snapshot test: generate C++ from the old monolithic template and save as baseline
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');

const inputPath = path.join(__dirname, 'snapshot_input.json');
const templatePath = path.join(__dirname, '..', 'src', 'generator', 'templates', 'main.cpp.ejs');
const outputPath = path.join(__dirname, 'expected_output.cpp');

const ir = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const templateStr = fs.readFileSync(templatePath, 'utf8');

const cppCode = ejs.render(templateStr, {
  nodes: ir.tasks,
  edges: ir.flow,
});

fs.writeFileSync(outputPath, cppCode);
console.log('Baseline snapshot saved to:', outputPath);
console.log('--- Generated C++ ---');
console.log(cppCode);
