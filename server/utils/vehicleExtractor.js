/**
 * Vehicle Insurance Policy – type-specific extractor
 * Terminology: IDV, Registration No, Chassis No, Engine No,
 * Make/Model/Year, Own Damage, Third-Party, NCB, Cover Type
 */

function extractVehicleDetails(text) {
    return {
        vehicleType: findVehicleType(text),
        registrationNo: findRegistrationNo(text),
        chassisNo: findChassisNo(text),
        engineNo: findEngineNo(text),
        make: findMake(text),
        model: findVehicleModel(text),
        year: findManufactureYear(text),
        idv: findIDV(text),
        ncb: findNCB(text),
        coverType: findCoverType(text),
        thirdPartyLimit: findThirdPartyLimit(text),
    };
}

// ---------- helpers ----------

function findVehicleType(text) {
    const m = text.match(/(?:type\s+of\s+vehicle|vehicle\s+type|class\s+of\s+vehicle)\s*[:\-]?\s*(.+?)(?:\n|$)/i);
    if (m) return m[1].trim().substring(0, 60);
    if (/\b(?:two[\s-]?wheeler|motorcycle|scooter|bike)\b/i.test(text)) return 'Two-Wheeler';
    if (/\b(?:private\s+car|four[\s-]?wheeler|sedan|hatchback|suv|car)\b/i.test(text)) return 'Private Car';
    if (/\b(?:commercial|goods\s+vehicle|truck|lorry|bus)\b/i.test(text)) return 'Commercial Vehicle';
    return '';
}

function findRegistrationNo(text) {
    // Indian vehicle registration pattern e.g. MH02AB1234 or MH-02-AB-1234
    const m = text.match(/(?:registration\s*(?:no|number|#)|reg\.\s*no|vehicle\s*no)\s*[.:\-]?\s*([A-Z]{2}[-\s]?\d{2}[-\s]?[A-Z]{1,2}[-\s]?\d{1,4})/i)
        || text.match(/\b([A-Z]{2}[-\s]?\d{2}[-\s]?[A-Z]{1,2}[-\s]?\d{4})\b/);
    return m ? m[1].trim() : '';
}

function findChassisNo(text) {
    const m = text.match(/chassis\s*(?:no|number|#)\s*[.:\-]?\s*([A-Z0-9]{5,25})/i);
    return m ? m[1].trim() : '';
}

function findEngineNo(text) {
    const m = text.match(/engine\s*(?:no|number|#)\s*[.:\-]?\s*([A-Z0-9]{5,25})/i);
    return m ? m[1].trim() : '';
}

function findMake(text) {
    const m = text.match(/(?:make|manufacturer|brand)\s*[:\-]?\s*([A-Za-z\s]+?)(?:\n|model|year|$)/i);
    if (m) return m[1].trim().substring(0, 30);
    // Known makes
    const makes = ['Maruti', 'Hyundai', 'Tata', 'Honda', 'Toyota', 'Ford', 'Mahindra', 'Bajaj', 'Hero', 'TVS', 'Yamaha', 'Suzuki', 'Kia', 'MG', 'Renault', 'Volkswagen', 'Skoda', 'Nissan', 'Jeep', 'Isuzu'];
    for (const make of makes) {
        if (new RegExp('\\b' + make + '\\b', 'i').test(text)) return make;
    }
    return '';
}

function findVehicleModel(text) {
    const m = text.match(/(?:model|variant)\s*[:\-]?\s*([A-Za-z0-9\s\-]+?)(?:\n|year|cc|engine|$)/i);
    return m ? m[1].trim().substring(0, 40) : '';
}

function findManufactureYear(text) {
    const m = text.match(/(?:year\s+of\s+(?:manufacture|mfg|mfr)|manufacturing\s+year|model\s+year|year)\s*[:\-]?\s*(\d{4})/i);
    if (m) return m[1];
    // Look for standalone year near vehicle context
    const ctx = text.match(/(?:vehicle|car|bike|motor)\b.{0,60}(\b(19|20)\d{2}\b)/i);
    return ctx ? ctx[1] : '';
}

function findIDV(text) {
    // Pattern 1: Explicit IDV / Insured Declared Value labels
    const explicit = text.match(
        /(?:IDV|insured\s+declared\s+value|declared\s+value|insured\s+value|vehicle\s+value|vehicle\s+IDV)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs|crore|crores))?)/i
    );
    if (explicit) return 'Rs. ' + explicit[1].trim();

    // Pattern 2: "IDV of Rs. XXXX" or "IDV @ Rs XXXX"
    const ofPattern = text.match(
        /IDV\s+(?:of|@|is|\=)\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*)/i
    );
    if (ofPattern) return 'Rs. ' + ofPattern[1].trim();

    // Pattern 3: Amount BEFORE the label – "Rs. 5,00,000 (IDV)"
    const beforeLabel = text.match(
        /(?:Rs\.?\s*|INR\s*)(\d[\d,\.]+)\s*[\(\[]\s*(?:IDV|insured\s+declared\s+value)[\)\]]/i
    );
    if (beforeLabel) return 'Rs. ' + beforeLabel[1].trim();

    // Pattern 4: "Own Damage Sum Insured" or "OD Sum Insured" — vehicle's declared value
    const odSI = text.match(
        /(?:own\s+damage|OD)\s+(?:sum\s+insured|cover)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*)/i
    );
    if (odSI) return 'Rs. ' + odSI[1].trim();

    // Pattern 5: "Total Sum Insured" or "Vehicle Sum Insured"
    const totalSI = text.match(
        /(?:total|vehicle|motor)\s+sum\s+insured\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*)/i
    );
    if (totalSI) return 'Rs. ' + totalSI[1].trim();

    // Pattern 6: "Market Value" (used when IDV = current market value)
    const marketVal = text.match(
        /(?:market\s+value|current\s+market\s+value)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*)/i
    );
    if (marketVal) return 'Rs. ' + marketVal[1].trim();

    // Pattern 7: Currency+amount near coverage/insured within 100 chars on the same line
    const lines = text.split('\n');
    for (const line of lines) {
        if (/\b(?:IDV|insured|coverage|cover(?:ed)?|declared|vehicle\s+insured|sum\s+insured)\b/i.test(line) &&
            !/(?:premium|tax|gst|fee|charge|deductible|excess|ncb|discount|payable)/i.test(line)) {
            const numM = line.match(/(?:Rs\.?\s*|INR\s*)(\d[\d,\.]+)/i);
            if (numM) {
                const val = parseFloat(numM[1].replace(/,/g, ''));
                if (val >= 10000) return 'Rs. ' + numM[1].trim();
            }
        }
    }

    // Pattern 8 (smart fallback): pick the LARGEST monetary amount that is not a premium
    // In vehicle policies the largest amount is almost always the IDV
    const allAmounts = [];
    const amtRe = /(?:Rs\.?\s*|INR\s*)(\d[\d,\.]+)/gi;
    let amtMatch;
    while ((amtMatch = amtRe.exec(text)) !== null) {
        const val = parseFloat(amtMatch[1].replace(/,/g, ''));
        const start = Math.max(0, amtMatch.index - 120);
        const ctx = text.substring(start, amtMatch.index + 30).toLowerCase();
        if (val >= 10000 && !/premium|tax|gst|fee|charge|ncb|discount|payable|deductible/i.test(ctx)) {
            allAmounts.push({ val, raw: amtMatch[1].trim() });
        }
    }
    if (allAmounts.length > 0) {
        allAmounts.sort((a, b) => b.val - a.val);
        return 'Rs. ' + allAmounts[0].raw;
    }

    return '';
}

function findNCB(text) {
    const m = text.match(/(?:NCB|no[\s-]?claim\s+bonus)\s*[:\-]?\s*(\d+\s*%?)/i);
    return m ? m[1].trim() : '';
}

function findCoverType(text) {
    if (/comprehensive\s+(?:cover|policy|insurance)/i.test(text)) return 'Comprehensive';
    if (/third[\s-]?party\s+(?:only|liability|cover)/i.test(text)) return 'Third-Party Only';
    if (/own\s+damage/i.test(text) && /third[\s-]?party/i.test(text)) return 'Comprehensive (OD + TP)';
    const m = text.match(/(?:type\s+of\s+cover|cover\s+type|policy\s+type)\s*[:\-]?\s*(.+?)(?:\n|$)/i);
    return m ? m[1].trim().substring(0, 60) : '';
}

function findThirdPartyLimit(text) {
    const m = text.match(/(?:third[\s-]?party\s+(?:liability\s+)?(?:limit|cover|amount))\s*[:\-]?\s*(?:Rs\.?\s*)?(\d[\d,\.]*)/i);
    return m ? 'Rs. ' + m[1] : '';
}

// ---------- Vehicle-specific coverage items ----------
function findVehicleCoverage(text) {
    const items = [];
    const checks = [
        { re: /own\s+damage\s+cover/i, t: 'Own Damage (OD) cover for your vehicle' },
        { re: /third[\s-]?party\s+(?:liability|insurance)/i, t: 'Third-Party Liability (mandatory by law)' },
        { re: /personal\s+accident\s+cover/i, t: 'Personal Accident cover for owner-driver' },
        { re: /fire(\s+and\s+|\s*&\s*)theft/i, t: 'Fire & Theft protection' },
        { re: /natural\s+calamit/i, t: 'Natural calamity damage (flood, earthquake, etc.)' },
        { re: /riot|strike|malicious/i, t: 'Riot, strike & malicious damage' },
        { re: /roadside\s+assist/i, t: 'Roadside Assistance (breakdown)' },
        { re: /zero\s+dep(?:reciation)?/i, t: 'Zero Depreciation add-on' },
        { re: /engine\s+protec/i, t: 'Engine Protection cover' },
        { re: /return\s+to\s+invoice/i, t: 'Return to Invoice cover' },
        { re: /consumable/i, t: 'Consumables cover' },
        { re: /passenger\s+(?:cover|accident)/i, t: 'Passenger Personal Accident cover' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items;
}

// ---------- Vehicle-specific exclusions ----------
function findVehicleExclusions(text) {
    const items = [];
    const checks = [
        { re: /wear\s+and\s+tear|mechanical\s+breakdown/i, t: 'Normal wear & tear / mechanical breakdown' },
        { re: /without\s+(?:valid\s+)?licen[sc]e|unlicensed/i, t: 'Driving without a valid licence' },
        { re: /drunk|DUI|DWI|intoxicat|alcohol/i, t: 'Driving under influence of alcohol/drugs' },
        { re: /outside\s+geographical\s+limits/i, t: 'Use outside geographical limits' },
        { re: /overload/i, t: 'Damage due to overloading' },
        { re: /consequential\s+loss/i, t: 'Consequential / indirect losses' },
        { re: /depreciation/i, t: 'Depreciation (unless Zero Dep add-on)' },
        { re: /war|terrorism/i, t: 'War, terrorism or nuclear perils' },
        { re: /electrical\s+(?:or\s+)?mechanical\s+failure/i, t: 'Electrical / mechanical failure' },
        { re: /commercial\s+use.*?private|private.*?commercial\s+use/i, t: 'Using private vehicle for commercial purposes' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items.length > 0 ? items.map(e => '• ' + e).join('\n') : '';
}

// ---------- Vehicle simple explanation ----------
function createVehicleExplanation(details, coverage, premium, duration) {
    const { idv, coverType, registrationNo, ncb } = details;

    // Resolve best coverage amount: prefer explicit IDV, else parse from the coverage string
    let coverageAmt = idv;
    if (!coverageAmt && coverage) {
        const fromCoverage = coverage.match(/Rs\.?\s*[\d,\.]+/i);
        if (fromCoverage) coverageAmt = fromCoverage[0].trim();
    }

    let txt = `Here's what your Vehicle Insurance means in simple words:\n\n`;
    txt += `🚗 YOUR VEHICLE POLICY:\nThis policy protects your vehicle from financial loss due to accidents, theft, and other covered events. `;
    if (coverType) txt += `You have a **${coverType}** policy.\n\n`;
    else txt += '\n\n';
    if (coverageAmt) txt += `💰 COVERAGE AMOUNT (IDV):\nYour vehicle is insured for **${coverageAmt}**. This is the maximum the insurer will pay if your vehicle is stolen or totalled.\n\n`;
    else txt += `💰 COVERAGE AMOUNT:\nRefer to your policy document for the Insured Declared Value (IDV) of your vehicle.\n\n`;
    if (ncb) txt += `🎁 NO-CLAIM BONUS (NCB):\nYou have a **${ncb}** NCB discount — awarded because no claims were made in the previous year. Protect it!\n\n`;
    if (premium) txt += `💵 PREMIUM:\nYou pay **${premium}** to keep this policy active.\n\n`;
    if (duration) txt += `📅 VALIDITY:\n${duration}\n\n`;
    if (registrationNo) txt += `🔢 REGISTRATION NO:\n${registrationNo}\n\n`;
    txt += `💡 TIPS:\n• Always carry a copy of this policy & your RC book\n• Renew before expiry to avoid losing NCB\n• For cashless claims, use only authorised workshops\n• Report any accident to insurer within 24–48 hours`;
    return txt;
}

module.exports = { extractVehicleDetails, findVehicleCoverage, findVehicleExclusions, createVehicleExplanation };
