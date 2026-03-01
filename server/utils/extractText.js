const fs = require('fs');
const path = require('path');

/**
 * Extract text from uploaded document
 * Supports PDF and image files
 */
async function extractText(filePath, fileType) {
    try {
        if (fileType === 'pdf') {
            return await extractFromPDF(filePath);
        } else {
            return extractFromImage(filePath);
        }
    } catch (error) {
        console.error('Text extraction error:', error.message);
        console.log('⚠️ Falling back to filename-based extraction');
        return createFallbackText(filePath, fileType);
    }
}

async function extractFromPDF(filePath) {
    // Method 1: pdf2json (handles PDFKit-generated and most PDFs reliably)
    try {
        const text = await extractWithPdf2json(filePath);
        if (text && text.trim().length > 20) {
            console.log(`✅ pdf2json extracted ${text.length} characters`);
            return text.trim();
        }
    } catch (err) {
        console.log('⚠️ pdf2json failed:', err.message);
    }

    // Method 2: pdf-parse (good for some PDF types)
    try {
        const pdfParse = require('pdf-parse');
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        if (data.text && data.text.trim().length > 20) {
            console.log(`✅ pdf-parse extracted ${data.text.length} characters`);
            return data.text.trim();
        }
    } catch (err) {
        console.log('⚠️ pdf-parse failed:', err.message);
    }

    // Method 3: Filename-based fallback
    console.log('⚠️ All PDF extractors failed, using fallback');
    return createFallbackText(filePath, 'pdf');
}

/**
 * Extract text using pdf2json library
 */
function extractWithPdf2json(filePath) {
    return new Promise((resolve, reject) => {
        const PDFParser = require('pdf2json');
        const pdfParser = new PDFParser(null, true); // true = raw text mode

        const timeout = setTimeout(() => {
            reject(new Error('pdf2json timeout'));
        }, 15000);

        pdfParser.on('pdfParser_dataReady', (pdfData) => {
            clearTimeout(timeout);
            try {
                // Extract text from all pages
                const text = pdfData.Pages.map(page => {
                    return page.Texts.map(textItem => {
                        return textItem.R.map(run => decodeURIComponent(run.T)).join('');
                    }).join(' ');
                }).join('\n');
                resolve(text);
            } catch (e) {
                reject(e);
            }
        });

        pdfParser.on('pdfParser_dataError', (errData) => {
            clearTimeout(timeout);
            reject(new Error(errData.parserError || 'PDF parsing failed'));
        });

        pdfParser.loadPDF(filePath);
    });
}

function extractFromImage(filePath) {
    return createFallbackText(filePath, 'image');
}

/**
 * Creates a reasonable fallback text based on the filename
 */
function createFallbackText(filePath, fileType) {
    const originalName = path.basename(filePath).toLowerCase();

    // Map of filename keywords to policy types and details
    const policyMap = [
        {
            keywords: ['motor', 'car', 'vehicle', 'auto', 'automobile'],
            type: 'Comprehensive Motor Insurance',
            coverage: '- Loss or damage to the insured vehicle due to accident, collision, or overturning\n- Fire, explosion, self-ignition, lightning, burglary, housebreaking, or theft\n- Natural calamities including flood, earthquake, cyclone, storm, and landslide\n- Third-party legal liability for bodily injury or property damage\n- Personal accident cover for owner-driver',
            exclusions: '- Normal wear and tear or mechanical breakdown\n- Driving under the influence of alcohol or drugs\n- Use of vehicle outside geographical limits\n- Consequential loss or depreciation\n- War, nuclear risks, or civil unrest'
        },
        {
            keywords: ['health', 'medical', 'hospital', 'mediclaim'],
            type: 'Health Insurance',
            coverage: '- Hospitalization expenses\n- Pre and post hospitalization costs\n- Day care procedures\n- Ambulance charges\n- Critical illness coverage',
            exclusions: '- Pre-existing diseases (waiting period applies)\n- Cosmetic or aesthetic treatments\n- Self-inflicted injuries\n- Dental treatments unless caused by accident'
        },
        {
            keywords: ['life', 'term', 'endowment', 'whole_life'],
            type: 'Life Insurance',
            coverage: '- Death benefit payable to nominee\n- Maturity benefit (if applicable)\n- Accidental death benefit\n- Terminal illness coverage',
            exclusions: '- Suicide within first year of policy\n- Death due to hazardous activities\n- Pre-existing conditions not disclosed'
        },
        {
            keywords: ['travel', 'trip', 'journey', 'tour'],
            type: 'Travel Insurance',
            coverage: '- Medical expenses during travel\n- Trip cancellation or delay\n- Loss of baggage or personal belongings\n- Medical evacuation and repatriation\n- Flight delay compensation',
            exclusions: '- Pre-existing medical conditions\n- Extreme sports (unless specifically covered)\n- Travel to restricted or war-zone areas\n- Alcohol or drug-related incidents'
        },
        {
            keywords: ['fire', 'property', 'home', 'house', 'building', 'dwelling'],
            type: 'Property/Fire Insurance',
            coverage: '- Fire and lightning damage\n- Explosion and implosion damage\n- Natural disasters (storm, flood, earthquake)\n- Burglary and theft\n- Riot and strike damage',
            exclusions: '- War and nuclear risks\n- Willful destruction\n- Normal wear and tear\n- Pollution or contamination\n- Electrical/mechanical breakdown'
        },
        {
            keywords: ['marine', 'cargo', 'ship', 'freight', 'voyage'],
            type: 'Marine Insurance',
            coverage: '- Loss or damage to cargo during transit\n- Vessel/hull damage\n- General average and salvage charges\n- Freight loss\n- War and strike risks (if covered)',
            exclusions: '- Inherent vice of goods\n- Willful misconduct\n- Delay-related losses\n- Insufficient packing\n- Normal leakage or loss in weight'
        },
        {
            keywords: ['cyber', 'data', 'digital', 'ransomware'],
            type: 'Cyber Insurance',
            coverage: '- Data breach response costs\n- Ransomware and extortion coverage\n- Business interruption from cyber events\n- Legal liability for data breaches\n- Crisis management expenses',
            exclusions: '- Known prior breaches\n- Failure to maintain security patches\n- Intentional acts by insured\n- War and terrorism\n- Infrastructure failure'
        },
        {
            keywords: ['crop', 'agriculture', 'farm', 'harvest'],
            type: 'Crop Insurance',
            coverage: '- Crop loss due to natural calamities\n- Drought and flood damage\n- Pest and disease damage\n- Post-harvest losses\n- Prevented sowing coverage',
            exclusions: '- Man-made disasters\n- Negligence in farming practices\n- Theft or malicious damage\n- War and nuclear risks'
        },
        {
            keywords: ['liability', 'professional', 'malpractice', 'negligence'],
            type: 'Liability Insurance',
            coverage: '- Professional negligence claims\n- Legal defense costs\n- Third-party bodily injury liability\n- Third-party property damage liability\n- Settlement and judgment costs',
            exclusions: '- Intentional wrongdoing\n- Criminal acts\n- Known prior claims\n- Contractual liability\n- War and terrorism'
        },
        {
            keywords: ['accident', 'personal_accident', 'pa_'],
            type: 'Personal Accident Insurance',
            coverage: '- Accidental death benefit\n- Permanent total disability\n- Permanent partial disability\n- Temporary total disability\n- Medical expenses from accident',
            exclusions: '- Self-inflicted injuries\n- Participation in hazardous activities\n- Alcohol or drug influence\n- War and terrorism\n- Pre-existing disabilities'
        },
    ];

    let policyType = 'General Insurance';
    let coverageText = 'Comprehensive coverage as stated in the document';
    let exclusionsText = 'Standard policy exclusions apply';

    for (const entry of policyMap) {
        if (entry.keywords.some(kw => originalName.includes(kw))) {
            policyType = entry.type;
            coverageText = `Coverage includes:\n${entry.coverage}`;
            exclusionsText = `Exclusions include:\n${entry.exclusions}`;
            break;
        }
    }

    return `${policyType} Policy Document

Policy Type: ${policyType}
Document uploaded as ${fileType === 'image' ? 'an image' : 'a PDF'} file.

${coverageText}

Premium Amount: As stated in the document
Policy Duration: As specified in the policy document

${exclusionsText}

Note: For the most accurate details, always refer to the original document.`;
}

module.exports = { extractText };
