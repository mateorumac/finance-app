export interface PdfStrings {
  // Cover
  decisionReport: string; decisionSummary: string; tagline: string;
  financialZone: string; runway: string; netMonthly: string;
  basedOnSnapshot: string; monthlyIncome: string; monthlyExpenses: string;
  liquidAssets: string; totalDebt: string; none: string; indefinite: string;
  runwaySuffix: string; monthUnit: string;
  // Cash flow labels
  monthlySurplus: string; monthlyDeficit: string;
  // Stability snapshot
  riskCritical: string; savingsDepletion: string; riskHigh: string;
  savingsDeclining: string; riskModerate: string; savingsStable: string;
  comfortBuffer: string;
  // Scenario insights
  insightSafeLongTerm: string; insightSafePositiveCF: string; insightSafeAssets: string;
  insightCautionBuffer: string; insightCautionReserve: string;
  insightStressNegCF: string; insightStressRunway: string; insightCritical: string;
  // Scenarios page
  scenariosTitle: string; scenariosSubtitle: string;
  // Comparison page
  comparisonSectionName: string; comparisonTitle: string; comparisonSubtitle: string;
  runwayEqual: string; runwayBothUnlimited: string; runwayApproxEqual: string;
  runwaySimilar: string; cfApproxEqual: string; cfSimilarFlow: string;
  bothScenarios: string; vsZone: string;
  runwayAdvantage: string; monthlyAdvantage: string; financialZoneMetric: string;
  bufferStrength: string; monthlyPosition: string; deltaFromBaseline: string;
  financialZoneFallback: string; structuralConsequence: string;
  // Comparison conclusion templates
  conclusionBetterZone: string; conclusionBothIndefinite: string;
  conclusionAIndefinite: string; conclusionBIndefinite: string;
  conclusionSimilarRunway: string; conclusionLonger: string;
  // Zone labels (badges / metric values)
  zoneLabelSafe: string; zoneLabelCaution: string; zoneLabelStress: string; zoneLabelCritical: string;
  // Zone labels in sentence context (grammatically declined; same as label in EN)
  zoneInSentenceSafe: string; zoneInSentenceCaution: string; zoneInSentenceStress: string; zoneInSentenceCritical: string;
  // Zone explanations
  zoneExplanationSafe: string; zoneExplanationCaution: string;
  zoneExplanationStress: string; zoneExplanationCritical: string;
  // Outcomes page
  outcomesTitle: string; outcomesSubtitle: string; outcomeSpread: string;
  outcomeIndefinite: string; outcomeNone: string; outcomeBestCase: string;
  outcomeRealistic: string; outcomeWorstCase: string; outcomeIdentical: string;
  // Outcome interpretations
  interpIndefinite: string; interpConservativeStable: string; interpLowVolatility: string;
  interpSafeModerate: string; interpSafeStrong: string; interpCautionModerate: string;
  interpCautionWide: string; interpStressModerate: string; interpStressHigh: string;
  interpCritical: string;
  // Timeline
  timelineTitle: string; timelineIntro: string; timelineEmpty: string;
  // WhatIfs / Resilience
  resilienceChecksTitle: string; whatNeedsTitle: string;
  resilienceIntro: string; whatNeedsIntro: string;
  // Combined Insights
  insightsSectionName: string; financialPositionTitle: string; financialPositionSubtitle: string;
  // Timeline+Zone
  riskOverviewSectionName: string;
  // Zone Summary
  zoneSummarySectionName: string; zoneSummaryTitle: string;
  // Invest page
  investSectionName: string; investPageTitle: string; investPageSubtitle: string;
  invest5yrTitle: string; invest5yrSubtitle: string;
  investTotalLabel: string;
  investGoodLabel: string; investAvgLabel: string; investPoorLabel: string;
  investGoodRate: string; investAvgRate: string; investPoorRate: string;
  investReturnsNote: string;
  investLiquidityTitle: string; investLiquiditySubtitle: string;
  investedAmount: string; investLiquidAfter: string;
  investBufferLabel: string; investBufferUnit: string;
  investAssessmentSafe: string; investAssessmentBorderline: string; investAssessmentRisky: string;
  investAssessmentLabel: string;
  investMonthlyTitle: string; investMonthlySubtitle: string;
  investMonthlyAmount: string; investMonthlyCashFlow: string;
  investSustainableSafe: string; investSustainableTight: string; investSustainableRisky: string;
  investSustainabilityLabel: string;
  investNoMonthlyTitle: string; investNoMonthlyDesc: string;
  investZoneLabel: string;
}

export const DEFAULT_PDF_STRINGS: PdfStrings = {
  decisionReport: 'Decision Report',
  decisionSummary: 'Decision Summary',
  tagline: 'A clear overview of your financial position and projected outcomes.',
  financialZone: 'Financial Zone',
  runway: 'Runway',
  netMonthly: 'Net Monthly',
  basedOnSnapshot: 'Based on your snapshot',
  monthlyIncome: 'Monthly Income',
  monthlyExpenses: 'Monthly Expenses',
  liquidAssets: 'Liquid / Investable Assets',
  totalDebt: 'Total Debt',
  none: 'None',
  indefinite: 'Indefinite',
  runwaySuffix: 'runway',
  monthUnit: 'mo',
  monthlySurplus: 'Monthly surplus',
  monthlyDeficit: 'Monthly deficit',
  riskCritical: 'Risk level: Critical',
  savingsDepletion: 'Savings depletion: Active',
  riskHigh: 'Risk level: High',
  savingsDeclining: 'Savings trajectory: Declining',
  riskModerate: 'Risk level: Moderate',
  savingsStable: 'Savings trajectory: Stable',
  comfortBuffer: 'Comfort buffer: {n} months',
  insightSafeLongTerm: 'This path supports long-term financial stability.',
  insightSafePositiveCF: 'Positive cash flow positions this scenario for sustained stability.',
  insightSafeAssets: 'Asset reserves support this path through the projected period.',
  insightCautionBuffer: 'Building a buffer now will reduce long-term financial exposure.',
  insightCautionReserve: 'A stronger reserve would reinforce the resilience of this path.',
  insightStressNegCF: 'Negative cash flow requires adjustment to preserve remaining runway.',
  insightStressRunway: 'Constrained runway warrants early planning to expand available options.',
  insightCritical: 'Immediate stabilization is required.',
  scenariosTitle: 'Scenarios',
  scenariosSubtitle: 'These scenarios illustrate how different decisions impact your financial runway.',
  comparisonSectionName: 'Comparison',
  comparisonTitle: 'Scenario Comparison',
  comparisonSubtitle: 'How these two paths differ in financial structure and outcome.',
  runwayEqual: 'Equal',
  runwayBothUnlimited: 'Both unlimited',
  runwayApproxEqual: '≈ Equal',
  runwaySimilar: 'Similar runway',
  cfApproxEqual: '≈ Equal',
  cfSimilarFlow: 'Similar monthly flow',
  bothScenarios: 'Both scenarios',
  vsZone: 'vs {zone}',
  runwayAdvantage: 'Runway advantage',
  monthlyAdvantage: 'Monthly advantage',
  financialZoneMetric: 'Financial zone',
  bufferStrength: 'Buffer Strength',
  monthlyPosition: 'Monthly Position',
  deltaFromBaseline: 'Delta from baseline',
  financialZoneFallback: 'Financial zone',
  structuralConsequence: 'Structural Consequence',
  conclusionBetterZone: '{betterSubject} maintains a {betterZone} financial position. {worseSubject} places you in the {worseZone} zone, a different risk class that reshapes your financial options over the months ahead.',
  conclusionBothIndefinite: 'Both paths are indefinitely sustainable. {strongerSubject} carries stronger monthly reserves, an advantage that compounds quietly but consistently over time.',
  conclusionAIndefinite: '{aSubject} sustains itself indefinitely. {bSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
  conclusionBIndefinite: '{bSubject} sustains itself indefinitely. {aSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
  conclusionSimilarRunway: 'Both scenarios leave you with nearly identical runway. The real distinction is monthly cash flow, a {cashDiff} gap that compounds in one direction or the other over time.',
  conclusionLonger: '{longerSubject} extends your financial stability by approximately {diff}. This represents a meaningfully wider planning horizon, giving you more time to adapt if circumstances shift.',
  zoneLabelSafe: 'Safe',
  zoneLabelCaution: 'Caution',
  zoneLabelStress: 'Stress',
  zoneLabelCritical: 'Critical',
  zoneInSentenceSafe: 'safe',
  zoneInSentenceCaution: 'caution',
  zoneInSentenceStress: 'stress',
  zoneInSentenceCritical: 'critical',
  zoneExplanationSafe: 'Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.',
  zoneExplanationCaution: 'You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.',
  zoneExplanationStress: 'Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.',
  zoneExplanationCritical: 'Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.',
  outcomesTitle: 'Range of Outcomes',
  outcomesSubtitle: 'Each scenario shows how your projected runway shifts across optimistic, realistic, and conservative conditions.',
  outcomeSpread: 'Spread',
  outcomeIndefinite: 'Indefinite',
  outcomeNone: 'None',
  outcomeBestCase: 'Best case',
  outcomeRealistic: 'Realistic',
  outcomeWorstCase: 'Worst case',
  outcomeIdentical: 'Best and worst case are identical under current assumptions.',
  interpIndefinite: 'Indefinitely sustainable under realistic conditions.',
  interpConservativeStable: 'Stable even under conservative assumptions.',
  interpLowVolatility: 'Low volatility across projections. Outcomes are tightly clustered.',
  interpSafeModerate: 'Stable with moderate upside. Downside remains well-contained.',
  interpSafeStrong: 'Strong upside potential with manageable downside exposure.',
  interpCautionModerate: 'Moderate variability. Buffer margin warrants ongoing attention.',
  interpCautionWide: 'Wide outcome range. Planning flexibility becomes a key advantage.',
  interpStressModerate: 'Notable downside exposure. Buffer is constrained under pressure.',
  interpStressHigh: 'High downside risk with limited recovery margin.',
  interpCritical: 'Extreme outcome range. Immediate planning attention is advised.',
  timelineTitle: 'Risk Timeline',
  timelineIntro: 'Key financial milestones based on your current trajectory and scenario assumptions.',
  timelineEmpty: 'No milestones for this scenario.',
  resilienceChecksTitle: 'Resilience Checks',
  whatNeedsTitle: 'What Needs to Go Right',
  resilienceIntro: 'Checks to help you sustain your current financial health over time.',
  whatNeedsIntro: 'Key conditions that need to hold for this scenario to work as planned.',
  insightsSectionName: 'Insights',
  financialPositionTitle: 'Financial Position',
  financialPositionSubtitle: 'A clear view of your financial stability and long-term flexibility.',
  riskOverviewSectionName: 'Risk Overview',
  zoneSummarySectionName: 'Zone Summary',
  zoneSummaryTitle: 'Zone Summary',
  investSectionName: 'Investment Analysis',
  investPageTitle: 'Investment Analysis',
  investPageSubtitle: 'A breakdown of the financial impact of this investing scenario.',
  invest5yrTitle: '5-Year Projection',
  invest5yrSubtitle: 'Illustrative growth at different return rates. Not a guarantee.',
  investTotalLabel: 'Total invested over 5 years',
  investGoodLabel: 'Good', investAvgLabel: 'Average', investPoorLabel: 'Poor',
  investGoodRate: '~7% / year', investAvgRate: '~3.5% / year', investPoorRate: '~−1% / year',
  investReturnsNote: 'These are illustrative projections only. Real returns vary and are not guaranteed.',
  investLiquidityTitle: 'Liquidity Impact',
  investLiquiditySubtitle: 'What changes immediately when you move money into investments.',
  investedAmount: 'Amount invested',
  investLiquidAfter: 'Liquid savings remaining',
  investBufferLabel: 'Emergency buffer',
  investBufferUnit: 'months',
  investAssessmentSafe: 'Safe to invest. Your emergency fund stays healthy.',
  investAssessmentBorderline: 'Borderline. Consider investing a slightly smaller amount.',
  investAssessmentRisky: 'Risky. Emergency reserve falls below safe levels.',
  investAssessmentLabel: 'Assessment',
  investMonthlyTitle: 'Monthly Contribution',
  investMonthlySubtitle: 'How your regular investment affects cash flow and runway.',
  investMonthlyAmount: 'Monthly contribution',
  investMonthlyCashFlow: 'Net cash flow',
  investSustainableSafe: 'Sustainable. Fits within income without touching savings.',
  investSustainableTight: 'Manageable, but watch your buffer. Runway: {runway}.',
  investSustainableRisky: 'Too aggressive. Consider a smaller monthly amount.',
  investSustainabilityLabel: 'Monthly sustainability',
  investNoMonthlyTitle: 'One-time investment only',
  investNoMonthlyDesc: 'No monthly contribution was set for this scenario.',
  investZoneLabel: 'Scenario zone',
};
