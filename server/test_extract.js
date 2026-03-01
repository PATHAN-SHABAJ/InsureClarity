const { extractText } = require('./utils/extractText');
const { generateSummary } = require('./utils/generateSummary');
const fs = require('fs');
const path = require('path');

const uploadsDir = './uploads';
const files = fs.readdirSync(uploadsDir).filter(f => f.endsWith('.pdf')).sort();
const recentFiles = files.slice(-3);

let output = '';
(async () => {
    for (const file of recentFiles) {
        output += '\n========== TESTING: ' + file + ' ==========\n';
        try {
            const text = await extractText(path.join(uploadsDir, file), 'pdf');
            output += 'Extracted length: ' + text.length + '\n';
            output += 'First 200 chars: ' + text.substring(0, 200) + '\n';

            const summary = generateSummary(text);
            output += 'POLICY NAME: ' + summary.policyName + '\n';
            output += 'COVERAGE: ' + (summary.coverage || '').substring(0, 200) + '\n';
            output += 'PREMIUM: ' + summary.premium + '\n';
            output += 'DURATION: ' + summary.duration + '\n';
            output += 'EXCLUSIONS: ' + (summary.exclusions || '').substring(0, 200) + '\n';
            output += 'HOLDER: ' + JSON.stringify(summary.policyHolderInfo) + '\n';
        } catch (e) {
            output += 'ERROR: ' + e.message + '\n';
        }
    }
    fs.writeFileSync('test_results.txt', output);
    console.log('DONE - saved to test_results.txt');
})();
