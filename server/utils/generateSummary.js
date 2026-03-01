/**
 * Generate a simple, plain-English summary from extracted policy text.
 * This is rule-based text simplification — NO AI scoring, NO risk prediction.
 * The goal: user reads this and UNDERSTANDS their policy.
 * Supports Life, Vehicle & Health insurance with type-specific terminology.
 */
const { extractVehicleDetails, findVehicleCoverage, findVehicleExclusions, createVehicleExplanation } = require('./vehicleExtractor');
const { extractLifeDetails, findLifeCoverage, findLifeExclusions, createLifeExplanation } = require('./lifeExtractor');
const { extractHealthDetails, findHealthCoverage, findHealthExclusions, createHealthExplanation } = require('./healthExtractor');

function generateSummary(extractedText, policyType) {
    try {
        // Normalize the text: replace multiple spaces with single, handle line breaks
        const text = normalizeText(extractedText);
        const type = (policyType || 'life').toLowerCase();

        // Debug: log full extracted text for troubleshooting
        console.log('📄 Policy type:', type);
        console.log('📄 Extracted text length:', text.length);
        console.log('📄 ===== FULL EXTRACTED TEXT =====');
        console.log(text.substring(0, 2000));
        console.log('📄 ===== END TEXT =====');

        const policyName = findPolicyName(text);
        const policyHolderInfo = findPolicyHolderInfo(text);
        const premium = findPremium(text);
        const duration = findDuration(text);

        // --- Type-specific extraction ---
        let coverage, exclusions, simpleExplanation;
        let vehicleDetails = {}, lifeDetails = {}, healthDetails = {};

        if (type === 'vehicle') {
            vehicleDetails = extractVehicleDetails(text);
            const coverageItems = findVehicleCoverage(text);
            // Use IDV as the primary coverage amount for vehicles
            const idvLine = vehicleDetails.idv ? vehicleDetails.idv : '';
            coverage = idvLine
                ? (coverageItems.length > 0
                    ? `IDV: ${idvLine}\n\nKey coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : `IDV: ${idvLine}`)
                : (coverageItems.length > 0
                    ? `Key coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : findCoverage(text));
            exclusions = findVehicleExclusions(text) || findExclusions(text);
            simpleExplanation = createVehicleExplanation(vehicleDetails, coverage, premium, duration);

        } else if (type === 'health') {
            healthDetails = extractHealthDetails(text);
            const coverageItems = findHealthCoverage(text);
            const siLine = healthDetails.sumInsured ? healthDetails.sumInsured : '';
            coverage = siLine
                ? (coverageItems.length > 0
                    ? `Sum Insured: ${siLine}\n\nKey coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : `Sum Insured: ${siLine}`)
                : (coverageItems.length > 0
                    ? `Key coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : findCoverage(text));
            exclusions = findHealthExclusions(text) || findExclusions(text);
            simpleExplanation = createHealthExplanation(healthDetails, coverage, premium, duration);

        } else {
            // Default: Life insurance
            lifeDetails = extractLifeDetails(text);
            const coverageItems = findLifeCoverage(text);
            const sumAssuredLine = lifeDetails.sumAssured ? lifeDetails.sumAssured : '';
            coverage = sumAssuredLine
                ? (coverageItems.length > 0
                    ? `Sum Assured: ${sumAssuredLine}\n\nKey coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : `Sum Assured: ${sumAssuredLine}`)
                : (coverageItems.length > 0
                    ? `Key coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`
                    : findCoverage(text));
            exclusions = findLifeExclusions(text) || findExclusions(text);
            simpleExplanation = createLifeExplanation(lifeDetails, coverage, premium, duration);
        }

        return {
            policyName,
            policyHolderInfo,
            coverage,
            premium,
            duration,
            exclusions,
            simpleExplanation,
            vehicleDetails,
            lifeDetails,
            healthDetails,
        };
    } catch (error) {
        console.error('Summary generation error:', error.message);
        return getDefaultSummary();
    }
}

function normalizeText(text) {
    // Normalize all currency symbols to "Rs " first
    let normalized = text
        .replace(/ν/g, 'Rs ')
        .replace(/₹/g, 'Rs ')
        .replace(/rs\./gi, 'Rs ')
        // Replace bullet characters with standard dash on new line
        .replace(/•/g, '\n- ')
        .replace(/►/g, '\n- ')
        .replace(/■/g, '\n- ')
        .replace(/○/g, '\n- ')
        .replace(/●/g, '\n- ')
        .replace(/▪/g, '\n- ')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n');

    // Normalize dashes used as bullets (but not in date ranges or negative numbers)
    normalized = normalized.replace(/\n\s*[-–—]\s+/g, '\n- ');

    // ALWAYS split at numbered section boundaries like ". 2. Exclusions" or ". 3. Claims"
    // This handles single-line PDFs where sections are glued together
    normalized = normalized
        // Split before "N. SectionName" patterns (e.g., "2. Exclusions", "3. Claims Procedure")
        .replace(/\.\s+(\d+\.\s+(?:Coverage|Exclusion|Claim|Premium|Term|Condition|Benefit|Duration|General|Special|Important|Declaration|Endorsement|Schedule|Note|Section|Part|Grievance|How\s+to)[^\n]{0,30})/gi, '.\n$1')
        // Split before standalone section headings after a period
        .replace(/\.\s+((?:Exclusion|Claim\s*Procedure|Claim\s*Process|Terms\s+and\s+Conditions|General\s+Conditions|General\s+Exclusions|Policy\s+Exclusions|Permanent\s+Exclusions|Standard\s+Exclusions|Premium\s+Details|How\s+to\s+Claim|Important\s+Notes?|Disclaimer|Declaration|Grievance)s?)\b/gi, '.\n$1')
        // Split before dash-bullets that follow a period (". - Item" → ".\n- Item")
        .replace(/\.\s+(- [A-Z])/g, '.\n$1');

    // Additional splitting for truly single-line text
    if (!normalized.includes('\n') || normalized.split('\n').length < 5) {
        normalized = normalized
            // Split before numbered sections like "1. Coverage" or "2. Exclusions"
            .replace(/\s+(\d+\.\s+[A-Z])/g, '\n$1')
            // Split before key field labels (generic for all policy types)
            .replace(/\s+((?:Policy|Sum|Premium|Coverage|Exclusion|Claims|Terms|Authorized|Beneficiary|Nominee|Insured|Total|Annual|Net|Gross|Liability|Maximum|Minimum)\s*(?:Number|Period|Type|Name|Term|Insured|Assured|Amount|Paid|Payable|Details|Limit|Value|Cover|Duration|Holder)?)\s*:/g, '\n$1:')
            // Split before bullet items that start with dash
            .replace(/\s+(- [A-Z])/g, '\n$1')
            // Split before lettered items like "a)" or "(a)"
            .replace(/\s+([a-z]\)\s+[A-Z])/g, '\n$1')
            .replace(/\s+(\([a-z]\)\s+[A-Z])/g, '\n$1');
    }

    return normalized;
}

function findPolicyName(text) {
    // Negative patterns: these are NOT policy names - they are coverage/exclusion/field content
    const notPolicyName = /(?:policy\s*(?:number|no|#|period|holder)|premium|sum\s+insured|address|email|phone|date|coverage\s*(?:details|includes|amount)|exclusion|loss\s+or\s+damage|fire|theft|hospitali|ambulance|third[\s-]?party|accidental|nominee|beneficiary|conditions?\s+(?:apply|terms)|grace\s+period|revival|waiting|deductible|provide|submit|must|shall|subject|refer|contact|notify)/i;

    // Look for prominent title text in first few lines
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 3);

    for (let i = 0; i < Math.min(lines.length, 10); i++) {
        let line = lines[i];
        // If line is too long and has a colon, take only the part before the first field label
        if (line.length > 80 && line.includes(':')) {
            const parts = line.split(/(?:Issued\s+by|Insurance\s+Company|Policy\s+Number|Policyholder|Policy\s*Holder|Date|Address|Sum|Premium)\s*:/i);
            if (parts[0].trim().length > 5) {
                line = parts[0].trim();
            }
        }
        // Title-like: contains INSURANCE or POLICY, not a field label or coverage item
        if (/(?:INSURANCE|POLICY|ASSURANCE|COVER\b)/i.test(line) &&
            line.length < 80 &&
            !notPolicyName.test(line)) {
            return cleanText(line);
        }
    }

    // Try common patterns
    const patterns = [
        /policy\s*(?:name|title|type)\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /type\s*of\s*(?:policy|insurance|cover)\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /(?:certificate|schedule)\s+of\s+(.+?insurance.+?)(?:\n|$)/i,
        /^(.{5,60}?(?:insurance|policy|assurance)\b.{0,20}?)$/im,
    ];

    for (const p of patterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 3 && m[1].trim().length < 80 &&
            !notPolicyName.test(m[1])) {
            return cleanText(m[1]);
        }
    }

    // Count keyword frequency to determine the dominant policy type
    const typeScores = [
        { re: /health|medical|hospital|healthcare|patient|diagnosis|treatment|hospitali[sz]ation|surgery|doctor|clinical/gi, name: 'Health Insurance Policy' },
        { re: /motor\b|vehicle|car\b|auto\b|driving|registration|chassis|engine.?no|automobile/gi, name: 'Motor Vehicle Insurance Policy' },
        { re: /\blife\b|death\b|survival|nominee|maturity|endowment|whole.life|term.plan/gi, name: 'Life Insurance Policy' },
        { re: /\bhome\b|property|dwelling|building|household|residential|structure/gi, name: 'Home/Property Insurance Policy' },
        { re: /travel|trip|journey|passport|destination|baggage|flight/gi, name: 'Travel Insurance Policy' },
        { re: /\bfire\b|arson|combustion|conflagration/gi, name: 'Fire Insurance Policy' },
        { re: /marine|cargo|shipment|vessel|freight|voyage|hull/gi, name: 'Marine Insurance Policy' },
        { re: /crop|agricultural|harvest|farming|yield|drought/gi, name: 'Crop Insurance Policy' },
        { re: /cyber|data.breach|hacking|ransomware|phishing/gi, name: 'Cyber Insurance Policy' },
        { re: /liability|negligence|third.party|indemnity|malpractice/gi, name: 'Liability Insurance Policy' },
        { re: /commercial|business|enterprise|corporate/gi, name: 'Commercial Insurance Policy' },
        { re: /personal.accident|accidental|disability|dismemberment/gi, name: 'Personal Accident Insurance Policy' },
        { re: /education|scholarship|academic/gi, name: 'Education Insurance Policy' },
        { re: /pension|retirement|annuity/gi, name: 'Pension/Retirement Insurance Policy' },
    ];

    let bestMatch = null;
    let bestScore = 0;
    for (const { re, name } of typeScores) {
        const matches = text.match(re);
        const score = matches ? matches.length : 0;
        if (score > bestScore) {
            bestScore = score;
            bestMatch = name;
        }
    }

    if (bestMatch) return bestMatch;

    // Last resort: check if it's an insurance document at all
    if (/insurance|policy|insured|premium|coverage|claim/i.test(text)) {
        return 'General Insurance Policy Document';
    }

    return 'Insurance Policy Document';
}

/**
 * Extract policy holder information: name, policy number, insurance company
 */
function findPolicyHolderInfo(text) {
    const info = {
        holderName: '',
        policyNumber: '',
        insuranceCompany: ''
    };

    // --- Policy Holder Name ---
    const holderPatterns = [
        /policy\s*holder\s*(?:name)?\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /policyholder\s*(?:name)?\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /insured\s*(?:name|person)\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /name\s+of\s+(?:the\s+)?(?:insured|policy\s*holder|proposer)\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /(?:proposer|life\s+assured|assured)\s*(?:name)?\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /(?:holder|insured|proposer|assured)\s*(?:name)?\s*[:\-]\s*(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Shri\.?|Smt\.?)?\s*(.+?)(?:\n|$)/i,
        /(?:name)\s*[:\-]\s*(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Shri\.?|Smt\.?)?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})(?:\n|$)/i,
    ];

    for (const p of holderPatterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 2 && m[1].trim().length < 80) {
            const name = m[1].trim()
                .replace(/\s*(?:policy|number|no|address|email|phone|dob|date|age|gender|occupation).*$/i, '')
                .trim();
            if (name.length > 2 && !/^\d+$/.test(name) && !/^(?:N\/A|nil|none|not\s)/i.test(name)) {
                info.holderName = cleanText(name);
                break;
            }
        }
    }

    // --- Policy Number ---
    const numberPatterns = [
        /policy\s*(?:no|number|#|ref)\s*[.:\-]?\s*([A-Z0-9][\w\-\/]+)/i,
        /(?:certificate|reference|contract)\s*(?:no|number|#)\s*[.:\-]?\s*([A-Z0-9][\w\-\/]+)/i,
        /(?:no|number)\s*[.:\-]\s*([A-Z]{1,5}[\-\/]?\d{3,}[\w\-\/]*)/i,
    ];

    for (const p of numberPatterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 3 && m[1].trim().length < 40) {
            info.policyNumber = m[1].trim();
            break;
        }
    }

    // --- Insurance Company ---
    const companyPatterns = [
        /(?:insurance\s+company|insurer|underwritten\s+by|issued\s+by|insured\s+with|company\s+name)\s*[:\-]\s*(.+?)(?:\n|$)/i,
        /([A-Z][A-Za-z\s&]+(?:Insurance|Assurance|Life|General)\s+(?:Co\b\.?|Company|Corporation|Ltd\.?|Limited|Pvt\.?|Private)[\w\s.]*?)(?:\n|$)/i,
        /([A-Z][A-Za-z\s&]+(?:Insurance|Assurance)[\w\s.]*?(?:Ltd|Limited|Inc|Corporation|Company))\.?(?:\n|$)/i,
    ];

    for (const p of companyPatterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 3 && m[1].trim().length < 100) {
            const company = m[1].trim()
                .replace(/\s*(?:address|phone|email|website|office|branch|head).*$/i, '')
                .trim();
            if (company.length > 3 && !/^(?:N\/A|nil|none)/i.test(company)) {
                info.insuranceCompany = cleanText(company);
                break;
            }
        }
    }

    return info;
}

// Currency symbol pattern - handles ₹, ν (pdf2json encoding of ₹), Rs, INR, $, €, etc.
const CURRENCY = '(?:Rs\.?|INR|₹|ν|Rupees?|USD|\\$|EUR|€)';
const CURRENCY_RE_STR = CURRENCY + '\\s*';

/**
 * Find all monetary amounts in the text and return them with their context
 */
function findAllAmounts(text) {
    const amounts = [];

    // Pattern 1: Currency symbol followed by number
    const amountRegex1 = new RegExp(CURRENCY_RE_STR + '([\\d,]+(?:\\.\\d{1,2})?(?:\\s*(?:lakh|lakhs|crore|crores|million|billion|lac|lacs))?(?:\\s*\\/-)?)', 'gi');
    // Pattern 2: Number followed by /- (Indian format without currency symbol)
    const amountRegex2 = /([\d,]{4,}(?:\.\d{1,2})?)\s*\/-/gi;
    // Pattern 3: Large numbers (5+ digits or with Indian comma format like 15,00,000) near text context
    const amountRegex3 = /\b(\d{1,3}(?:,\d{2,3})*(?:,\d{3})?)(?:\.\d{1,2})?\b/g;

    const addAmount = (match, numGroup, fullMatch) => {
        const amount = fullMatch.trim();
        const numStr = numGroup.replace(/[,\s\/-]/g, '');
        const numVal = parseFloat(numStr);
        if (numVal >= 500 && !isNaN(numVal)) {
            const start = Math.max(0, match.index - 150);
            const end = Math.min(text.length, match.index + fullMatch.length + 150);
            const context = text.substring(start, end).toLowerCase();
            // Avoid duplicates
            if (!amounts.find(a => a.index === match.index)) {
                amounts.push({ amount, numVal, context, index: match.index });
            }
        }
    };

    let match;
    while ((match = amountRegex1.exec(text)) !== null) {
        addAmount(match, match[1], match[0]);
    }
    while ((match = amountRegex2.exec(text)) !== null) {
        addAmount(match, match[1], match[0]);
    }
    // Only use Pattern 3 for numbers in Indian comma format (like 15,00,000 or 25,00,000)
    while ((match = amountRegex3.exec(text)) !== null) {
        const numStr = match[1].replace(/,/g, '');
        if (numStr.length >= 5) { // At least 5 digits (10,000+)
            addAmount(match, match[1], match[0]);
        }
    }

    // Sort by position in text
    amounts.sort((a, b) => a.index - b.index);
    return amounts;
}

/**
 * ULTIMATE FALLBACK: Line-by-line scanner for completely unstructured text
 * Scans every line looking for relevant info based on field type
 */
function lineScanForField(text, fieldType) {
    const lines = text.split(/\n/);
    const amountRegex = /(?:Rs\s*|INR\s*)?(\d{1,3}(?:,\d{2,3})*(?:,\d{3})?)(?:\.\d{1,2})?\s*(?:\/-)?/g;

    if (fieldType === 'coverage') {
        // Look for ANY line that has a coverage-related keyword AND a monetary amount
        const coverageWords = /(?:sum\s*insured|cover(?:age|ed)?|assured|insured|protect|benefit|limit|indemnity|IDV)/i;
        let foundAmount = '';
        const foundItems = [];

        for (const line of lines) {
            const lower = line.toLowerCase();
            // Skip exclusion/claim lines
            if (/exclusion|claim|procedure|not\s+cover|waiting/i.test(lower)) continue;

            if (coverageWords.test(line)) {
                // Check if this line has a number
                const numMatch = line.match(/(?:Rs\s*)?(\d{1,3}(?:,\d{2,3})*(?:,\d{3})?)(?:\.\d{1,2})?/);
                if (numMatch) {
                    const numVal = parseFloat(numMatch[1].replace(/,/g, ''));
                    if (numVal >= 1000 && !foundAmount) {
                        foundAmount = 'Rs. ' + numMatch[1];
                    }
                }
                // Also collect descriptive text
                const cleaned = line.trim().replace(/^[-•*\d.)]+\s*/, '').trim();
                if (cleaned.length > 10 && cleaned.length < 200 && foundItems.length < 8) {
                    foundItems.push(cleaned);
                }
            }

            // Also collect bullet items that describe coverage
            if (/^[-•*]\s+/.test(line.trim()) && !/exclusion|claim|procedure|not\s+cover|waiting/i.test(lower)) {
                const item = line.trim().replace(/^[-•*]\s+/, '').trim();
                if (item.length > 10 && item.length < 200 && foundItems.length < 8 &&
                    /(?:cover|protect|insure|damage|loss|liability|expense|benefit|accident|fire|theft|flood|hospital|medical|death)/i.test(item)) {
                    foundItems.push(item);
                }
            }
        }

        if (foundAmount && foundItems.length > 0) {
            return `${foundAmount}\n\nKey coverage includes:\n${foundItems.map(i => '• ' + i).join('\n')}`;
        } else if (foundAmount) {
            return foundAmount;
        } else if (foundItems.length > 0) {
            return `Key coverage includes:\n${foundItems.map(i => '• ' + i).join('\n')}`;
        }
        return '';
    }

    if (fieldType === 'premium') {
        // Look for ANY line with "premium" and a number
        for (const line of lines) {
            if (/premium/i.test(line)) {
                const numMatch = line.match(/(?:Rs\s*)?(\d{1,3}(?:,\d{2,3})*(?:,\d{3})?)(?:\.\d{1,2})?/);
                if (numMatch) {
                    const numVal = parseFloat(numMatch[1].replace(/,/g, ''));
                    if (numVal >= 100) {
                        return 'Rs. ' + numMatch[1];
                    }
                }
            }
        }
        // Look for lines with "pay" or "charge" and a number
        for (const line of lines) {
            if (/(?:pay|charge|fee|installment|annual|yearly|monthly)\b/i.test(line) &&
                !/(?:claim|cover|insured|benefit|sum)/i.test(line)) {
                const numMatch = line.match(/(?:Rs\s*)?(\d{1,3}(?:,\d{2,3})*(?:,\d{3})?)(?:\.\d{1,2})?/);
                if (numMatch) {
                    const numVal = parseFloat(numMatch[1].replace(/,/g, ''));
                    if (numVal >= 100 && numVal < 10000000) {
                        return 'Rs. ' + numMatch[1];
                    }
                }
            }
        }
        return '';
    }

    return '';
}

function findCoverage(text) {
    const C = CURRENCY_RE_STR;
    // Step 1: Find sum insured / coverage amount using strict patterns
    const amountPatterns = [
        new RegExp('sum\\s+insured\\s*(?:\\([^)]*\\))?\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+(?:\\s*(?:lakh|lakhs|crore|crores|million|billion|lac|lacs))?)', 'i'),
        new RegExp('(?:coverage|cover)\\s*(?:amount)?\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        new RegExp('sum\\s+assured\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        new RegExp('(?:insured\\s+(?:value|amount)|IDV|total\\s+(?:coverage|cover|sum))\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        new RegExp('(?:liability|indemnity)\\s+limit\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        new RegExp('(?:maximum|max)\\s*(?:coverage|cover|limit|benefit)\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        // Reverse: amount before label
        new RegExp(C + '([\\d,\\.]+(?:\\s*(?:lakh|lakhs|crore|crores|million|billion|lac|lacs))?)(?:\\s*\\([^)]*\\))?\\s*(?:sum\\s+insured|coverage|cover)', 'i'),
        // Without currency symbol: "Sum Insured: 25,00,000" or "Sum Insured 2500000"
        /sum\s+insured\s*(?:\([^)]*\))?\s*[:\-]?\s*([\d,\.]+(?:\s*(?:lakh|lakhs|crore|crores|million|billion|lac|lacs))?)/i,
    ];

    let coverageAmount = '';
    for (const p of amountPatterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 2) {
            const numStr = m[1].replace(/[,\s]/g, '');
            if (parseFloat(numStr) >= 1000) { // Must be at least 1000 to be a coverage amount
                coverageAmount = 'Rs. ' + cleanText(m[1]);
                break;
            }
        }
    }

    // Step 1b: Smart fallback — find monetary amounts near coverage-related keywords
    if (!coverageAmount) {
        const allAmounts = findAllAmounts(text);
        for (const { amount, context, numVal } of allAmounts) {
            if (/sum\s*insured|cover(?:age|ed)|assured|insured\s*value|idv|benefit|indemnity|limit/i.test(context) &&
                !/premium|paid|payable|gst|tax|fee|charge|deductible|excess/i.test(context)) {
                coverageAmount = amount;
                break;
            }
        }
        // If still nothing, pick the largest monetary amount (likely the coverage)
        if (!coverageAmount && allAmounts.length > 0) {
            const sorted = [...allAmounts].sort((a, b) => b.numVal - a.numVal);
            // The largest amount is probably coverage, unless it's near "premium"
            for (const item of sorted) {
                if (!/premium|paid|payable|gst|tax/i.test(item.context)) {
                    coverageAmount = item.amount;
                    break;
                }
            }
        }
    }

    // Step 2: Extract coverage bullet points from the Coverage section
    const coverageHeadings = [
        '\\d+\\.\\s*Coverage\\s*Details',
        'Coverage\\s*Details',
        'What\\s+is\\s+Covered',
        'Scope\\s+of\\s+Cover',
        '(?:Key\\s*)?Benefits',
        'Policy\\s*Benefits',
        'Coverage\\s*(?:Summary|Overview|Includes|Provided)',
        'Covers?\\s*(?:Include[ds]?|Provided)',
        'Perils?\\s*Covered',
        'Risks?\\s*Covered',
        'What\\s+(?:We|This\\s+Policy)\\s+Cover',
        'Inclusions',
        'Sum\\s+Insured\\s+Breakup',
        'Coverage\\s+Type',
        'Protection\\s+(?:Details|Offered|Provided)',
        'Plan\\s*(?:Details|Benefits|Features)',
    ];
    const coverageItems = extractBulletItems(text, coverageHeadings);

    // Step 3: If still no bullet items, try extracting key coverage info from the full text
    if (coverageItems.length === 0) {
        const genericCoverageItems = extractGenericCoverageItems(text);
        if (genericCoverageItems.length > 0) {
            coverageItems.push(...genericCoverageItems);
        }
    }

    if (coverageAmount && coverageItems.length > 0) {
        return `${coverageAmount}\n\nKey coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`;
    } else if (coverageAmount) {
        return coverageAmount;
    } else if (coverageItems.length > 0) {
        return `Key coverage includes:\n${coverageItems.map(i => '• ' + i).join('\n')}`;
    }

    // ULTIMATE FALLBACK: Line-by-line scan for ANY coverage info
    const lineScanCoverage = lineScanForField(text, 'coverage');
    if (lineScanCoverage) return lineScanCoverage;

    return 'Coverage details are mentioned in your policy document. Please view the original document for specific coverage amounts and types.';
}

/**
 * Extract coverage-related items by searching for common coverage keywords
 * Used when structured section extraction fails
 */
function extractGenericCoverageItems(text) {
    const items = [];
    const coverageKeywords = [
        { re: /(?:hospitali[sz]ation|in-?patient)\s+(?:expenses?|costs?|charges?|coverage|cover)/i, t: 'Hospitalization expenses' },
        { re: /(?:pre|post)[\s-]*hospitali[sz]ation/i, t: 'Pre and post hospitalization costs' },
        { re: /day\s*care\s+(?:procedures?|treatment|surgery)/i, t: 'Day care procedures' },
        { re: /ambulance\s+(?:charges?|cover|expenses?)/i, t: 'Ambulance charges' },
        { re: /(?:own\s+damage|OD)\s+cover/i, t: 'Own damage cover for the vehicle' },
        { re: /third[\s-]*party\s+(?:liability|cover|insurance)/i, t: 'Third-party liability coverage' },
        { re: /personal\s+accident\s+cover/i, t: 'Personal accident cover' },
        { re: /(?:fire|theft|burglary)\s+(?:cover|protection|damage)/i, t: 'Fire and theft protection' },
        { re: /natural\s+(?:calamit|disaster)/i, t: 'Natural calamity/disaster coverage' },
        { re: /death\s+benefit/i, t: 'Death benefit payable to nominee' },
        { re: /maturity\s+benefit/i, t: 'Maturity benefit' },
        { re: /accidental\s+death/i, t: 'Accidental death benefit' },
        { re: /(?:critical|serious)\s+illness/i, t: 'Critical illness coverage' },
        { re: /(?:loss|damage)\s+(?:of|to)\s+(?:baggage|luggage)/i, t: 'Loss/damage of baggage' },
        { re: /trip\s+(?:cancellation|delay|interruption)/i, t: 'Trip cancellation/delay coverage' },
        { re: /(?:medical|emergency)\s+(?:evacuation|repatriation)/i, t: 'Medical evacuation/repatriation' },
        { re: /(?:property|building|structure)\s+damage/i, t: 'Property/building damage coverage' },
        { re: /(?:flood|storm|cyclone|earthquake)\s+(?:cover|damage|protection)/i, t: 'Natural disaster coverage' },
        { re: /(?:cargo|goods|shipment)\s+(?:loss|damage|cover)/i, t: 'Cargo/goods protection' },
        { re: /(?:data|cyber)\s+(?:breach|loss|theft)\s+cover/i, t: 'Data breach/cyber loss coverage' },
        { re: /(?:professional|medical)\s+(?:liability|negligence|malpractice)/i, t: 'Professional liability coverage' },
        { re: /(?:dental|vision|optical)\s+(?:cover|treatment|expenses?)/i, t: 'Dental/vision coverage' },
        { re: /(?:organ\s+donor|transplant)\s+(?:cover|expenses?)/i, t: 'Organ transplant coverage' },
        { re: /(?:domiciliary|home)\s+(?:treatment|hospitali[sz]ation)/i, t: 'Domiciliary/home treatment coverage' },
        { re: /(?:roadside|breakdown)\s+assist/i, t: 'Roadside/breakdown assistance' },
        { re: /(?:crop|yield|harvest)\s+(?:loss|damage|protect)/i, t: 'Crop/yield loss protection' },
        { re: /(?:income|salary)\s+(?:protection|replacement|loss)/i, t: 'Income/salary protection' },
        { re: /(?:disability|permanent\s+total)/i, t: 'Disability coverage' },
        { re: /(?:rental|temporary\s+accommodation)/i, t: 'Temporary accommodation/rental coverage' },
    ];

    for (const { re, t } of coverageKeywords) {
        if (re.test(text) && items.length < 8) {
            items.push(t);
        }
    }

    return items;
}

function findPremium(text) {
    const C = CURRENCY_RE_STR;
    // Strict patterns first - with all currency variants
    const patterns = [
        new RegExp('premium\\s*(?:paid|amount|payable)?\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+(?:\\s*\\([^)]*\\))?)', 'i'),
        new RegExp('total\\s+premium\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+(?:\\s*\\([^)]*\\))?)', 'i'),
        new RegExp('(?:annual|yearly|monthly|net|gross)\\s+premium\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+(?:\\s*\\([^)]*\\))?)', 'i'),
        new RegExp('premium\\s*(?:inclusive|including|incl\\.?)\\s*(?:of\\s+)?(?:GST|tax)\\s*[:\\-]?\\s*' + C + '([\\d,\\.]+)', 'i'),
        // Without currency symbol: "Premium Amount: 32,480" or "Premium: 32480"
        /premium\s*(?:paid|amount|payable)?\s*[:\-]?\s*([\d,\.]+(?:\s*\([^)]*\))?)(?=\s|\n|$)/i,
        // Reverse: currency+amount before the word premium
        new RegExp(C + '([\\d,\\.]+)\\s*(?:premium|per\\s+(?:month|year|annum)|annually|monthly|quarterly)', 'i'),
    ];

    for (const p of patterns) {
        const m = text.match(p);
        if (m && m[1].trim().length > 2) {
            const numStr = m[1].replace(/[,\s\(\)]/g, '').replace(/InclusiveofGST/i, '');
            if (parseFloat(numStr) >= 100) {
                return 'Rs. ' + cleanText(m[1]);
            }
        }
    }

    // Smart fallback: find monetary amounts near "premium" in context
    const allAmounts = findAllAmounts(text);
    for (const { amount, context } of allAmounts) {
        if (/premium/i.test(context) && !/sum\s*insured|coverage|cover\s*amount/i.test(context)) {
            return amount;
        }
    }

    // Another fallback: look for amount near "pay", "payment", "charge"
    for (const { amount, context } of allAmounts) {
        if (/(?:pay(?:able|ment)?|charge|fee|installment|instalment|gst|tax)\b/i.test(context) &&
            !/(?:claim|coverage|cover|insured|assured|benefit|limit|sum)/i.test(context)) {
            return amount;
        }
    }

    // ULTIMATE FALLBACK: Line-by-line scan for premium
    const lineScanPremium = lineScanForField(text, 'premium');
    if (lineScanPremium) return lineScanPremium;

    return 'Premium amount is specified in your policy document. Please check the original document for exact payment details.';
}

function findDuration(text) {
    const patterns = [
        // "Policy Period: 01 January 2026 - 31 December 2026"
        /policy\s+period\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4}\s*[\-–—to]+\s*\d{1,2}\s+\w+\s+\d{4})/i,
        /policy\s+period\s*[:\-]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\s*[\-–—to]+\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
        /period\s+of\s+insurance\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4}\s*[\-–—to]+\s*\d{1,2}\s+\w+\s+\d{4})/i,
        /valid(?:ity)?\s*(?:from)?\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4}\s*[\-–—to]+\s*\d{1,2}\s+\w+\s+\d{4})/i,
        /(?:cover|coverage|insurance)\s*period\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4}\s*[\-–—to]+\s*\d{1,2}\s+\w+\s+\d{4})/i,
        /(?:from|start|commence)\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4})\s*.*?(?:to|end|expir|till|until)\s*[:\-]?\s*(\d{1,2}\s+\w+\s+\d{4})/i,
        /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*(?:to|–|—|-)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
        /policy\s+term\s*[:\-]?\s*(\d+\s*(?:year|yr|month)s?)/i,
        /(\d+)\s*(?:year|yr)s?\s*(?:policy|plan|term|period)/i,
        /(?:tenure|term|duration)\s*[:\-]?\s*(\d+\s*(?:year|yr|month)s?)/i,
        /voyage\s*(?:from|period)\s*[:\-]?\s*(.+?)(?:\n|$)/i,
    ];

    for (const p of patterns) {
        const m = text.match(p);
        if (m) {
            // Handle start-end pattern with two capture groups
            if (m[2]) {
                return cleanText(m[1]) + ' to ' + cleanText(m[2]);
            }
            return cleanText(m[1]);
        }
    }

    // Smart fallback: look for date ranges anywhere in text
    const dateRangeMatch = text.match(/(\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4})\s*[\-–—to]+\s*(\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4})/i);
    if (dateRangeMatch) {
        return cleanText(dateRangeMatch[1]) + ' to ' + cleanText(dateRangeMatch[2]);
    }

    // Try DD/MM/YYYY format anywhere
    const dateRangeMatch2 = text.match(/(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\s*(?:to|–|—|-)\s*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/);
    if (dateRangeMatch2) {
        return cleanText(dateRangeMatch2[1]) + ' to ' + cleanText(dateRangeMatch2[2]);
    }

    // Try "X year(s)" or "X month(s)" anywhere
    const termMatch = text.match(/(\d+)\s*(?:year|yr|month)s?\s*(?:term|period|tenure|duration|plan|policy)/i);
    if (termMatch) {
        return termMatch[0].trim();
    }

    return 'Policy duration details are in your original document. Most policies run for 1 year from the date of purchase.';
}

function findExclusions(text) {
    // ONLY extract exclusions from proper exclusion headings
    // Do NOT include: Conditions, Terms, Premium Rules, Grace Period, Revival
    const exclusionHeadings = [
        '\\d+\\.\\s*Exclusions',
        '\\d+\\.\\s*Policy\\s+Exclusions',
        '\\d+\\.\\s*General\\s+Exclusions',
        '\\d+\\.\\s*Permanent\\s+Exclusions',
        'Exclusions\\s*(?::|$)',
        'Policy\\s+Exclusions',
        'General\\s+Exclusions',
        'Permanent\\s+Exclusions',
        'Standard\\s+Exclusions',
        'Not\\s+Covered',
        'What\\s+is\\s+Not\\s+Covered',
        'What\\s+(?:We|This\\s+Policy)\\s+(?:Do|Does)\\s+Not\\s+Cover',
        'Items?\\s+Not\\s+Covered',
        'Limitations?\\s+and\\s+Exclusions',
    ];
    const exclusionItems = extractBulletItems(text, exclusionHeadings);

    // Filter out items that are actually conditions/terms, not exclusions
    const filteredItems = exclusionItems.filter(item => {
        return !/^(?:grace\s+period|revival|renewal|premium\s+(?:rule|payment|due)|free[\s-]?look|cooling[\s-]?off|condition|term|clause|provision|notice\s+period)/i.test(item);
    });

    if (filteredItems.length > 0) {
        return filteredItems.map(i => '• ' + i).join('\n');
    }

    // Keyword-based fallback — simplified regexes for broader matching
    const found = [];
    const keywords = [
        { re: /wear\s+and\s+tear|mechanical\s+breakdown/i, t: 'Normal wear and tear or mechanical breakdown' },
        { re: /pre[\s-]?existing/i, t: 'Pre-existing conditions/diseases' },
        { re: /alcohol|drug\s+abuse|intoxicat/i, t: 'Alcohol/drug related incidents' },
        { re: /\bwar\b|terrorism/i, t: 'War and terrorism' },
        { re: /nuclear|radiation/i, t: 'Nuclear/radiation hazards' },
        { re: /suicide|self[\s-]?inflict/i, t: 'Suicide or self-inflicted injuries' },
        { re: /depreciation/i, t: 'Depreciation or consequential loss' },
        { re: /cosmetic|aesthetic|plastic\s+surgery/i, t: 'Cosmetic/aesthetic procedures' },
        { re: /intentional|willful|deliberate/i, t: 'Intentional or willful damage' },
        { re: /without\s+(?:valid\s+)?licen[sc]e|unlicensed/i, t: 'Operating without valid license' },
        { re: /experimental/i, t: 'Experimental treatments/procedures' },
        { re: /riot|civil\s+unrest/i, t: 'Civil unrest or riots' },
        { re: /geographical/i, t: 'Use outside geographical limits' },
        { re: /overload/i, t: 'Damage due to overloading' },
        { re: /hazardous/i, t: 'Hazardous activities' },
        { re: /consequential\s+loss/i, t: 'Consequential or indirect losses' },
        { re: /waiting\s+period/i, t: 'Conditions under waiting period' },
        { re: /maternity|pregnancy/i, t: 'Maternity/pregnancy (waiting period may apply)' },
        { re: /act\s+of\s+god/i, t: 'Act of God (unless specifically covered)' },
    ];

    for (const { re, t } of keywords) {
        if (re.test(text)) found.push(t);
    }

    if (found.length > 0) return found.map(e => '• ' + e).join('\n');

    // Ultra-fallback: look for any sentences containing "not covered" or "excluded"
    const lines = text.split(/\n/);
    const excludedLines = [];
    for (const line of lines) {
        if (/not\s+cover|excluded|will\s+not\s+pay|does\s+not\s+(?:cover|include|apply)|exception/i.test(line)) {
            const cleaned = line.trim().replace(/^[-•*]\s*/, '').trim();
            if (cleaned.length > 10 && cleaned.length < 200 && excludedLines.length < 7) {
                excludedLines.push(cleaned);
            }
        }
    }
    if (excludedLines.length > 0) return excludedLines.map(e => '• ' + e).join('\n');

    return 'Specific exclusions are listed in your policy document. Please review the original document for what is NOT covered.';
}

/**
 * Extract bullet-point items from a section identified by heading keywords
 * Handles multi-line text, single-line text, numbered lists, lettered lists, and various bullet formats
 */
function extractBulletItems(text, headingPatterns) {
    const items = [];

    // Section boundary keywords — stop extraction when these appear
    const sectionBreakWords = /\b(exclusion|claim|procedure|condition|waiting|terms\s+and\s+conditions|general\s+conditions|special\s+conditions|important\s+note|disclaimer|declaration|signature|endorsement|premium\s+(?:detail|payment|schedule)|how\s+to\s+claim|grievance)\b/i;

    for (const heading of headingPatterns) {
        // Find section start
        const headingRegex = new RegExp(heading, 'i');
        const headingMatch = text.match(headingRegex);
        if (!headingMatch) continue;

        const startIdx = headingMatch.index + headingMatch[0].length;
        const afterHeading = text.substring(startIdx);

        // Find section end: next major section header (improved boundary detection)
        const nextSectionMatch = afterHeading.match(
            /\n\s*(?:\d+\.\s+[A-Z][a-z]+|(?:Exclusion|Coverage|Premium|Claims?\s*Procedure|Terms|Duration|Policy\s+Period|Sum\s+Insured|Authorized|Important|Disclaimer|Signature|Declaration|Condition|General\s+(?:Terms|Conditions)|Special\s+Condition|Endorsement|Schedule|Note|Benefit|Section|Part|Chapter|Annexure|Appendix|Grievance|How\s+to\s+Claim)s?\s*(?:Details|:)?)\s*[\n:]/i
        );
        const sectionText = nextSectionMatch
            ? afterHeading.substring(0, nextSectionMatch.index)
            : afterHeading.substring(0, 1000);

        const sectionLines = sectionText.split(/\n/).filter(l => l.trim().length > 0);

        for (const line of sectionLines) {
            const cleaned = line.trim();

            // STOP if this line is a section boundary (exclusion, claim, procedure, etc.)
            if (sectionBreakWords.test(cleaned) && items.length > 0) {
                break;
            }

            // Match various bullet formats
            let item = null;
            if (/^[-–—]\s+/.test(cleaned)) {
                item = cleaned.replace(/^[-–—]\s+/, '');
            } else if (/^[a-z]\)\s+/i.test(cleaned)) {
                item = cleaned.replace(/^[a-z]\)\s+/i, '');
            } else if (/^\([a-z]\)\s+/i.test(cleaned)) {
                item = cleaned.replace(/^\([a-z]\)\s+/i, '');
            } else if (/^[ivxlc]+[.)]\s+/i.test(cleaned) && cleaned.length < 200) {
                item = cleaned.replace(/^[ivxlc]+[.)]\s+/i, '');
            } else if (/^\d+[.)]\s+/.test(cleaned)) {
                item = cleaned.replace(/^\d+[.)]\s+/, '');
            } else if (/^[A-Z]\.?\s+[A-Z]/i.test(cleaned) && cleaned.length > 15 && cleaned.length < 200) {
                item = cleaned;
            }

            if (item) {
                // STOP if the item itself starts with section boundary keywords
                if (sectionBreakWords.test(item) && items.length > 0) {
                    break;
                }

                // Truncate item if it contains section boundary text mid-sentence
                // e.g., "...up to ₹ 15,00,000. 2. Exclusions - Normal wear..."
                const boundaryMatch = item.match(/\.\s*\d+\.\s*(?:Exclusion|Claim|Term|Condition|Premium|General|Special|Important|Declaration|Grievance)/i);
                if (boundaryMatch) {
                    item = item.substring(0, boundaryMatch.index + 1).trim(); // Keep the period
                }
                // Also truncate at standalone boundary words after a period
                const boundaryMatch2 = item.match(/\.\s*(?:Exclusion|Claim\s*Procedure|Terms\s+and\s+Condition|General\s+Condition|How\s+to\s+Claim)/i);
                if (boundaryMatch2) {
                    item = item.substring(0, boundaryMatch2.index + 1).trim();
                }

                item = item.replace(/\.\s*$/, '').trim();
                // Filter out short items, field labels, and condition/clause fragments
                if (item.length > 8 && items.length < 10 &&
                    !/^\d+$/.test(item) &&
                    !/^(?:applicable\s|subject\s+to|provided\s+that|as\s+per|refer\s+to|see\s+clause|note\s*:|N\/A|nil|none|the\s+above|this\s+section)/i.test(item) &&
                    !/^(?:policy|premium|sum|insured|date|address|email|phone|name|number|period)/i.test(item)) {
                    items.push(item);
                }
            }
        }

        // If no structured bullets found, try splitting on ". - " pattern (single-line PDFs)
        if (items.length === 0) {
            const parts = sectionText.split(/\.\s+[-–—]\s+/);
            for (let i = 0; i < parts.length; i++) {
                let item = parts[i].trim().replace(/^[-–—]\s*/, '').replace(/\.\s*$/, '').trim();
                if (item.length > 8 && items.length < 10 &&
                    !/^(?:applicable|subject to|provided that|as per|refer to|see clause|note:|N\/A)/i.test(item)) {
                    items.push(item);
                }
            }
        }

        // Fallback: try extracting sentences from the section
        if (items.length === 0) {
            const sentences = sectionText.split(/[.;]\s+/);
            for (const sentence of sentences) {
                const trimmed = sentence.trim().replace(/^[-–—•*]\s*/, '').trim();
                if (trimmed.length > 10 && trimmed.length < 200 && items.length < 7 &&
                    !/^(?:applicable|subject to|provided that|as per|refer to|see clause|note:|the above|this section|N\/A)/i.test(trimmed) &&
                    !/^(?:policy|premium|sum|insured|date|address|email|phone|name|number|period)/i.test(trimmed) &&
                    !/^\d+$/.test(trimmed)) {
                    items.push(trimmed);
                }
            }
        }

        if (items.length > 0) break;
    }

    return items;
}

function createSimpleExplanation(policyName, coverage, premium, duration, exclusions) {
    // Extract just the amount from coverage (not the full bullet list)
    const coverageShort = coverage.match(/Rs\.?\s*[\d,\.]+(?:\s*(?:lakh|lakhs|crore|crores|million)?)?(?:\s*\([^)]*\))?/i)?.[0] || '';
    const premiumShort = premium.match(/Rs\.?\s*[\d,\.]+(?:\s*(?:lakh|lakhs|crore|crores|million)?)?(?:\s*\([^)]*\))?/i)?.[0] || '';

    let explanation = `Here's what your ${policyName} means in simple words:\n\n`;

    explanation += `📋 WHAT YOU HAVE:\n`;
    explanation += `You have a ${policyName}. Think of it as a safety net — you pay a regular amount, and in return, the insurance company promises to help you financially when something goes wrong that's covered by this policy.\n\n`;

    if (coverageShort) {
        explanation += `💰 YOUR PROTECTION:\n`;
        explanation += `Your policy protects you for up to ${coverageShort}. This is the maximum amount the insurance company will pay if you make a valid claim.\n\n`;
    } else {
        explanation += `💰 YOUR PROTECTION:\n`;
        explanation += `Your policy covers specific situations as described in the document. Check the coverage section above for details.\n\n`;
    }

    if (premiumShort) {
        explanation += `💵 WHAT YOU PAY:\n`;
        explanation += `You pay ${premiumShort} to keep this policy active. This is like your membership fee — as long as you pay it, you're protected.\n\n`;
    } else {
        explanation += `💵 WHAT YOU PAY:\n`;
        explanation += `You need to pay the premium amount listed in your policy document to keep your coverage active.\n\n`;
    }

    explanation += `📅 VALIDITY:\n`;
    if (duration && !duration.includes('duration details are in')) {
        explanation += `Your policy is valid for: ${duration}. After this period ends, you'll need to renew it to stay protected.\n\n`;
    } else {
        explanation += `Check your policy document for the exact validity period. Most policies are valid for 1 year and need renewal.\n\n`;
    }

    explanation += `⚠️ IMPORTANT THINGS TO KNOW:\n`;
    explanation += `Not everything is covered. The insurance company will NOT pay for certain situations (listed in the Exclusions section above). Make sure you read and understand what's excluded so you're not caught off guard.\n\n`;

    explanation += `💡 TIPS:\n`;
    explanation += `• Keep a copy of your policy document safe\n`;
    explanation += `• Know your policy number — you'll need it for claims\n`;
    explanation += `• Report any claims as soon as possible\n`;
    explanation += `• Renew your policy before it expires to avoid gaps in coverage`;

    return explanation;
}

function cleanText(text) {
    return text
        .replace(/\s+/g, ' ')
        .replace(/^\s*[-•*►■○●▪–—]\s*/g, '')
        .trim();
}

function getDefaultSummary() {
    return {
        policyName: 'Insurance Policy',
        coverage: 'Coverage details could not be fully extracted. Please review the original document.',
        premium: 'Premium details could not be extracted. Check the original document for payment information.',
        duration: 'Duration not clearly specified in the document.',
        exclusions: 'Please review the original document for exclusion details.',
        simpleExplanation: 'We had some trouble creating a complete summary. We recommend reading the original document carefully or uploading a clearer version.'
    };
}

module.exports = { generateSummary };
