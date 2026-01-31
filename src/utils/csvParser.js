
// Basic CSV Line Splitter handling quoted fields with commas
function parseCSVLine(text) {
    const result = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(cell.trim());
            cell = '';
        } else {
            cell += char;
        }
    }
    result.push(cell.trim());
    return result;
}

export const parseCSV = (csvText) => {
    const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length === 0) return [];

    const headers = parseCSVLine(lines[0]);

    const data = lines.slice(1).map(line => {
        const values = parseCSVLine(line);
        const entry = {};
        headers.forEach((header, index) => {
            entry[header] = values[index] ? values[index].replace(/^"|"$/g, '') : '';
        });
        return entry;
    });

    return data;
};

// Map CSV measures to App Trades
const measureToTrades = (measuresString) => {
    if (!measuresString || typeof measuresString !== 'string') return ['General Contracting']; // Default
    const measures = measuresString.toLowerCase();
    const trades = new Set();

    if (measures.includes('hvac') || measures.includes('heat pump') || measures.includes('ac')) trades.add('HVAC');
    if (measures.includes('electrical') || measures.includes('lighting') || measures.includes('smart')) trades.add('Electrical');
    if (measures.includes('plumbing') || measures.includes('water')) trades.add('Plumbing');
    if (measures.includes('roof')) trades.add('Roofing');
    if (measures.includes('insulation') || measures.includes('air sealing') || measures.includes('weatherization') || measures.includes('windows') || measures.includes('doors')) trades.add('Insulation');
    if (measures.includes('solar') || measures.includes('battery')) trades.add('Solar & Energy Storage');
    if (measures.includes('landscap')) trades.add('Landscaping');

    // Default if none matched or explicit
    if (trades.size === 0 || measures.includes('whole home')) trades.add('General Contracting');

    return Array.from(trades);
};

// Parse "$14,000" or "30% of Cost" to number
const parseAmount = (amountStr) => {
    if (!amountStr) return 0;
    // Check if it's a percentage or complex string
    const str = String(amountStr);
    if (str.includes('%')) return 0; // Or handle differently? For now, we need a number for display.

    const numericPart = str.replace(/[^0-9.]/g, '');
    return numericPart ? parseFloat(numericPart) : 0;
};

// Map CSV Data to App Data Model
export const processRebateData = (rawCsvData) => {
    return rawCsvData.map((row, index) => {
        const maxRebate = parseAmount(row['Max Rebate Amount']);
        const eligibleTrades = measureToTrades(row['Eligible Measures']);

        // Parse Payout Time (e.g. "90-180" -> 135 average)
        let payoutTime = 45; // Default
        const timeMatch = row['Avg Payout Time (Days)']?.match(/(\d+)/g);
        if (timeMatch) {
            if (timeMatch.length === 2) {
                payoutTime = Math.ceil((parseInt(timeMatch[0]) + parseInt(timeMatch[1])) / 2);
            } else {
                payoutTime = parseInt(timeMatch[0]);
            }
        }

        // BEMO Payout calculation (approx 85-90% of rounded max rebate)
        const bemoPayout = maxRebate > 0 ? Math.floor(maxRebate * 0.9) : 0;

        return {
            rebate_id: `CSV-${index + 1}`,
            utility_name: row['Utility Provider'] || 'Unknown Utility',
            program_name: row['Program Name'] || 'Rebate Program',
            description: row['Additional Notes'] || row['Rebate Type'],
            rebate_amount_min: 0, // CSV only has max
            rebate_amount_max: maxRebate,
            eligible_trades: eligibleTrades,
            required_certifications: row['License/Certification Required'] ? [row['License/Certification Required']] : [],
            geographic_coverage: {
                states: row['State'] === 'ALL' ? ['Nationwide'] : [row['State']],
                counties: [row['City']]
            },
            program_status: 'active',
            deadline: row['Program End Date'] || 'Ongoing',
            bemo_payout: bemoPayout,
            payment_timeline_days: payoutTime,
            match_score: 95, // Mock score
            tags: [row['Rebate Type'], ...eligibleTrades].filter(Boolean).map(t => t.toUpperCase()),
            instant_credit: row['Repayment Type'] === 'Instant', // This field wasn't in CSV but logical guess
        };
    }).filter(r => r.rebate_amount_max > 0); // Filter out tax credits or percentage only for now to keep card UI clean
};
