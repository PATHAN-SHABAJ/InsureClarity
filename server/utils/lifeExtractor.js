/**
 * Life Insurance Policy – type-specific extractor
 * Terminology: Sum Assured, Death Benefit, Maturity Benefit,
 * Nominee, Plan Type, Premium Payment Term, Surrender Value, Loan Facility
 */

function extractLifeDetails(text) {
    return {
        sumAssured: findSumAssured(text),
        nomineeName: findNominee(text),
        planType: findLifePlanType(text),
        premiumPaymentTerm: findPremiumPaymentTerm(text),
        maturityBenefit: findMaturityBenefit(text),
        deathBenefit: findDeathBenefit(text),
        surrenderValue: findSurrenderValue(text),
        loanFacility: findLoanFacility(text),
    };
}

function findSumAssured(text) {
    const m = text.match(/(?:sum\s+assured|life\s+cover|death\s+cover|face\s+value)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs|crore|crores))?)/i);
    return m ? 'Rs. ' + m[1].trim() : '';
}

function findNominee(text) {
    const m = text.match(/(?:nominee|beneficiary)\s*(?:name)?\s*[:\-]?\s*(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Shri\.?|Smt\.?)?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})(?:\n|$)/i);
    return m ? m[1].trim() : '';
}

function findLifePlanType(text) {
    if (/term\s+(?:plan|insurance|policy|life)/i.test(text)) return 'Term Life Plan';
    if (/whole\s+life/i.test(text)) return 'Whole Life Plan';
    if (/endowment/i.test(text)) return 'Endowment Plan';
    if (/ULIP|unit[\s-]?linked/i.test(text)) return 'ULIP (Unit-Linked)';
    if (/money\s+back/i.test(text)) return 'Money-Back Plan';
    if (/child\s+(?:plan|policy)/i.test(text)) return 'Child Plan';
    if (/pension|annuity|retirement/i.test(text)) return 'Pension / Annuity Plan';
    const m = text.match(/(?:plan\s+name|policy\s+type|plan\s+type)\s*[:\-]?\s*(.+?)(?:\n|$)/i);
    return m ? m[1].trim().substring(0, 60) : '';
}

function findPremiumPaymentTerm(text) {
    const m = text.match(/(?:premium\s+(?:payment\s+)?term|PPT|payment\s+term)\s*[:\-]?\s*(\d+\s*(?:year|yr|month)s?)/i)
        || text.match(/(?:pay|paying)\s+(?:premium|for)\s+(\d+\s*(?:year|yr|month)s?)/i);
    return m ? m[1].trim() : '';
}

function findMaturityBenefit(text) {
    const m = text.match(/(?:maturity\s+benefit|maturity\s+amount|survival\s+benefit|maturity\s+value)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs|crore|crores))?)/i);
    return m ? 'Rs. ' + m[1].trim() : '';
}

function findDeathBenefit(text) {
    const m = text.match(/(?:death\s+benefit|death\s+cover|death\s+claim|sum\s+payable\s+on\s+death)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*(?:\s*(?:lakh|lakhs|crore|crores))?)/i);
    return m ? 'Rs. ' + m[1].trim() : '';
}

function findSurrenderValue(text) {
    const m = text.match(/(?:surrender\s+value|guaranteed\s+surrender|paid[\s-]up\s+value)\s*[:\-]?\s*(?:Rs\.?\s*|INR\s*)?(\d[\d,\.]*)/i);
    return m ? 'Rs. ' + m[1].trim() : (/(surrender\s+value|paid[\s-]?up)/i.test(text) ? 'Available (refer policy document)' : '');
}

function findLoanFacility(text) {
    if (/loan\s+(?:against\s+policy|on\s+policy|facility)|policy\s+loan/i.test(text)) return 'Available (subject to conditions)';
    return '';
}

// Life-specific coverage items
function findLifeCoverage(text) {
    const items = [];
    const checks = [
        { re: /death\s+benefit/i, t: 'Death benefit paid to nominee' },
        { re: /maturity\s+benefit/i, t: 'Maturity benefit on policy completion' },
        { re: /accidental\s+death\s+benefit/i, t: 'Accidental Death Benefit (ADB)' },
        { re: /waiver\s+of\s+premium/i, t: 'Waiver of Premium on disability' },
        { re: /critical\s+illness/i, t: 'Critical Illness benefit' },
        { re: /disability|dismemberment/i, t: 'Permanent Total Disability cover' },
        { re: /terminal\s+illness/i, t: 'Terminal Illness benefit' },
        { re: /bonus|reversionary\s+bonus/i, t: 'Bonuses / reversionary bonus (if applicable)' },
        { re: /survival\s+benefit/i, t: 'Survival benefit at periodic intervals' },
        { re: /income\s+benefit/i, t: 'Regular income benefit for family' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items;
}

function findLifeExclusions(text) {
    const items = [];
    const checks = [
        { re: /suicide/i, t: 'Suicide within first 1–2 years' },
        { re: /pre[- ]?existing/i, t: 'Pre-existing conditions (health riders)' },
        { re: /war|terrorism/i, t: 'Death due to war or terrorism' },
        { re: /alcohol|drug\s+abuse/i, t: 'Death under influence of alcohol/drugs' },
        { re: /hazardous\s+activity|adventure/i, t: 'Death from hazardous/adventure activities' },
        { re: /criminal\s+act/i, t: 'Death while committing a criminal act' },
        { re: /aviation|aircraft/i, t: 'Aviation-related death (if not covered)' },
        { re: /misstatement|concealment/i, t: 'Claims void on material misstatement' },
    ];
    for (const { re, t } of checks) {
        if (re.test(text) && items.length < 8) items.push(t);
    }
    return items.length > 0 ? items.map(e => '• ' + e).join('\n') : '';
}

function createLifeExplanation(details, coverage, premium, duration) {
    const { sumAssured, nomineeName, planType, premiumPaymentTerm, maturityBenefit } = details;
    let txt = `Here's what your Life Insurance means in simple words:\n\n`;
    txt += `🛡️ YOUR LIFE COVER:\nThis policy provides financial security to your family in case of your unfortunate demise. `;
    if (planType) txt += `You hold a **${planType}**.\n\n`;
    else txt += '\n\n';
    if (sumAssured) txt += `💰 SUM ASSURED (Death Benefit):\nIf something happens to you, your nominee receives **${sumAssured}**.\n\n`;
    if (nomineeName) txt += `👤 NOMINEE:\n${nomineeName} will receive the death benefit.\n\n`;
    if (maturityBenefit) txt += `🎯 MATURITY BENEFIT:\nIf you survive the policy term, you receive **${maturityBenefit}**.\n\n`;
    if (premiumPaymentTerm) txt += `⏱️ PREMIUM PAYMENT TERM:\nYou need to pay premiums for **${premiumPaymentTerm}**.\n\n`;
    if (premium) txt += `💵 PREMIUM:\nYou pay **${premium}** to keep this policy active.\n\n`;
    if (duration) txt += `📅 POLICY TERM:\n${duration}\n\n`;
    txt += `💡 TIPS:\n• Keep your nominee information up to date\n• Pay premiums on time — missing may lapse the policy\n• Check the free-look period (usually 15–30 days) if needed\n• Keep the policy bond / documents safe`;
    return txt;
}

module.exports = { extractLifeDetails, findLifeCoverage, findLifeExclusions, createLifeExplanation };
