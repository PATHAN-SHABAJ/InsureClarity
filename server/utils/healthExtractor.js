/**
 * Health Insurance Policy – type-specific extractor
 * Terminology: Sum Insured, Room Rent Limit, Co-pay, Pre-Existing Disease (PED),
 * Waiting Period, Network Hospitals, Cashless, Maternity, Critical Illness
 */

function extractHealthDetails(text) {
    return {
        sumInsured: findHealthSumInsured(text),
        roomRentLimit: findRoomRentLimit(text),
        copay: findCopay(text),
        preExistingWaitPeriod: findPEDWaitPeriod(text),
        networkHospitals: findNetworkHospitals(text),
        cashlessLimit: findCashlessLimit(text),
        maternityBenefit: findMaternityBenefit(text),
        criticalIllnessCover: findCriticalIllnessCover(text),
    };
}

function findHealthSumInsured(text) {
    const m = text.match(/(?:sum\s+insured|coverage\s+amount|floater\s+sum\s+insured)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs|crore|crores))?)/i);
    return m ? 'Rs. ' + m[1].trim() : '';
}

function findRoomRentLimit(text) {
    const m = text.match(/room\s+(?:rent\s+)?(?:limit|cap|charge|capping)\s*[:\-]?\s*(?:Rs\.?\s*)?(\d[\d,\.]*(?:\s*(?:per\s+day)?)|single\s+(?:private\s+)?room|no\s+capping|no\s+limit)/i);
    if (m) return m[1].trim();
    if (/no\s+(?:room\s+rent\s+)?capping|no\s+limit\s+on\s+room/i.test(text)) return 'No room rent capping';
    if (/single\s+(?:private\s+)?(?:A\/C\s+)?room/i.test(text)) return 'Single Private AC Room';
    if (/1%\s+of\s+sum\s+insured/i.test(text)) return '1% of Sum Insured per day';
    return '';
}

function findCopay(text) {
    const m = text.match(/co[\s-]?pay(?:ment|able)?\s*[:\-]?\s*(\d+\s*%)/i)
        || text.match(/(\d+\s*%)\s*co[\s-]?pay/i);
    if (m) return m[1].trim();
    if (/no\s+co[\s-]?pay/i.test(text)) return 'No co-pay applicable';
    return '';
}

function findPEDWaitPeriod(text) {
    const m = text.match(/(?:pre[\s-]?existing\s+(?:disease|condition|illness)?|PED)\s*(?:waiting\s+period|wait\s+period|exclusion\s+period)?\s*[:\-]?\s*(\d+\s*(?:year|yr|month)s?)/i)
        || text.match(/waiting\s+period\s+(?:of\s+)?for\s+(?:pre[\s-]?existing|PED)\s*[:\-]?\s*(\d+\s*(?:year|yr|month)s?)/i);
    return m ? m[1].trim() : '';
}

function findNetworkHospitals(text) {
    const m = text.match(/(?:network\s+hospitals?|cashless\s+hospitals?|empanelled\s+hospitals?)\s*[:\-]?\s*(\d[\d,]*\+?)/i);
    if (m) return m[1].trim() + '+ hospitals';
    if (/network\s+hospital|cashless\s+hospital|empanelled/i.test(text)) return 'Available (refer insurer\'s list)';
    return '';
}

function findCashlessLimit(text) {
    const m = text.match(/cashless\s+(?:limit|cover|facility|hospitali[sz]ation)\s*[:\-]?\s*(?:Rs\.?\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs))?)/i);
    if (m) return 'Rs. ' + m[1].trim();
    if (/cashless\s+(?:facility|treatment|hospitali[sz]ation)/i.test(text)) return 'Available at network hospitals';
    return '';
}

function findMaternityBenefit(text) {
    const m = text.match(/maternity\s+(?:benefit|cover|expenses?)\s*[:\-]?\s*(?:Rs\.?\s*)?(\d[\d,\.]*)/i);
    if (m) return 'Rs. ' + m[1].trim();
    if (/maternity\s+(?:benefit|cover|expense)/i.test(text)) return 'Covered (check waiting period)';
    return '';
}

function findCriticalIllnessCover(text) {
    const m = text.match(/critical\s+illness\s+(?:cover|sum|benefit)\s*[:\-]?\s*(?:Rs\.?\s*)?(\d[\d,\.]*)/i);
    if (m) return 'Rs. ' + m[1].trim();
    if (/critical\s+illness/i.test(text)) return 'Covered (refer policy for list of illnesses)';
    return '';
}

// Health-specific coverage items
function findHealthCoverage(text) {
    const items = [];
    const checks = [
        { re: /in[\s-]?patient\s+hospitali[sz]ation/i, t: 'In-patient hospitalisation expenses' },
        { re: /pre[\s-]?hospitali[sz]ation/i, t: 'Pre-hospitalisation expenses (30–60 days)' },
        { re: /post[\s-]?hospitali[sz]ation/i, t: 'Post-hospitalisation expenses (60–90 days)' },
        { re: /day[\s-]?care\s+(?:procedure|treatment|surgery)/i, t: 'Day-care procedures (no 24-hr admission needed)' },
        { re: /ambulance\s+(?:charge|cover|expense)/i, t: 'Ambulance charges' },
        { re: /domiciliary\s+(?:hospitali[sz]ation|treatment)/i, t: 'Domiciliary / home hospitalisation' },
        { re: /organ\s+donor|transplant/i, t: 'Organ donor expenses' },
        { re: /ayush|ayurveda|homoeopathy|yoga|naturopathy|unani|siddha/i, t: 'AYUSH treatments (Ayurveda, Yoga, etc.)' },
        { re: /restore\s+benefit|recharge|refill/i, t: 'Sum Insured restoration / refill benefit' },
        { re: /no\s+claim\s+bonus|NCB/i, t: 'No-Claim Bonus (increased cover on no claims)' },
        { re: /new\s+born|maternity/i, t: 'Maternity & newborn expenses' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items;
}

function findHealthExclusions(text) {
    const items = [];
    const checks = [
        { re: /pre[\s-]?existing/i, t: 'Pre-existing diseases (waiting period applies)' },
        { re: /cosmetic|aesthetic|plastic\s+surgery/i, t: 'Cosmetic / aesthetic surgeries' },
        { re: /dental(?!\s+(?:accident|injury))/i, t: 'Routine dental treatment' },
        { re: /eyesight|vision|optical\s+(?:correction|lens)/i, t: 'Routine vision correction (specs, contacts)' },
        { re: /war|terrorism|nuclear/i, t: 'War, terrorism, nuclear hazards' },
        { re: /self[\s-]?inflict|suicide/i, t: 'Self-inflicted injuries / suicide attempt' },
        { re: /experimental|unproven/i, t: 'Experimental or unproven treatments' },
        { re: /alcohol|drugs?\s+abuse|substance/i, t: 'Illness/injury due to alcohol or drug abuse' },
        { re: /sexually\s+transmitted|HIV|AIDS/i, t: 'HIV / AIDS & STDs (unless expressly covered)' },
        { re: /obesity|weight\s+loss/i, t: 'Obesity / weight-loss treatments' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items.length > 0 ? items.map(e => '• ' + e).join('\n') : '';
}

function createHealthExplanation(details, coverage, premium, duration) {
    const { sumInsured, roomRentLimit, copay, preExistingWaitPeriod, networkHospitals } = details;
    let txt = `Here's what your Health Insurance means in simple words:\n\n`;
    txt += `🏥 YOUR HEALTH COVER:\nThis policy pays for medical expenses if you are hospitalised due to illness or injury.\n\n`;
    if (sumInsured) txt += `💰 SUM INSURED:\nYou are covered for up to **${sumInsured}** per policy year. This resets at renewal.\n\n`;
    if (roomRentLimit) txt += `🛏️ ROOM RENT:\nRoom rent is limited to **${roomRentLimit}**. Exceeding this may cause proportionate deduction in all bills.\n\n`;
    if (copay) txt += `💳 CO-PAY:\nYou pay **${copay}** of every claim from your own pocket; insurer pays the rest.\n\n`;
    if (preExistingWaitPeriod) txt += `⏳ PRE-EXISTING DISEASE WAITING PERIOD:\nIf you had any illness before buying this policy, it may not be covered for **${preExistingWaitPeriod}** from policy start.\n\n`;
    if (networkHospitals) txt += `🏨 NETWORK HOSPITALS:\n${networkHospitals} — you can avail cashless treatment without paying upfront.\n\n`;
    if (premium) txt += `💵 PREMIUM:\nYou pay **${premium}** to keep this policy active.\n\n`;
    if (duration) txt += `📅 VALIDITY:\n${duration}\n\n`;
    txt += `💡 TIPS:\n• Always check if your hospital is in the network for cashless benefit\n• Inform your TPA / insurer within 24–48 hrs of emergency admission\n• Planned admission? Inform at least 48–72 hrs in advance\n• Keep all medical bills, prescriptions, and discharge summaries`;
    return txt;
}

module.exports = { extractHealthDetails, findHealthCoverage, findHealthExclusions, createHealthExplanation };
