import { apiClient } from './apiClient';

/**
 * Safely parses the next review time from srsData across various field formats.
 */
const getNextReviewTime = (srsData: any) => {
    if (!srsData || !srsData.nextReview) return 0;
    const nr = srsData.nextReview;
    if (typeof nr.toDate === 'function') {
        return nr.toDate().getTime();
    }
    if (nr instanceof Date) {
        return nr.getTime();
    }
    if (typeof nr === 'string' || typeof nr === 'number') {
        const parsed = new Date(nr).getTime();
        return isNaN(parsed) ? 0 : parsed;
    }
    if (nr.seconds && typeof nr.seconds === 'number') {
        return nr.seconds * 1000;
    }
    return 0;
};

/**
 * Calculates a weakness/priority score for a vocabulary term.
 * Higher score = weaker term = should be practiced first.
 */
export const getPriorityScore = (item: any) => {
    let score = 0;
    const srs = item.srsData;

    // 1. Not mastered or no SRS data at all (highest priority to learn)
    if (!srs || srs.isKnown === false) {
        score += 2000;
    }

    // 2. Overdue status (nextReview)
    const now = Date.now();
    const nextReviewTime = getNextReviewTime(srs);
    if (nextReviewTime === 0) {
        // Never reviewed before (new word)
        score += 1000;
    } else if (nextReviewTime <= now) {
        // Overdue status: the more overdue, the more urgent
        const hoursOverdue = (now - nextReviewTime) / (1000 * 60 * 60);
        // Add 1000 base points for being due, plus bonus points for how long it has been waiting (capped at +1000)
        const overdueBonus = Math.min(1000, hoursOverdue * 10);
        score += 1000 + overdueBonus;
    }

    // 3. Fewer repetitions (lower repetition count = higher weakness/less familiar)
    const reps = srs?.repetitions || 0;
    score += Math.max(0, 10 - reps) * 50;

    // 4. Ease factor (lower ease factor = harder word = higher weakness)
    const ease = srs?.easeFactor || 2.5;
    score += (2.5 - Math.min(2.5, ease)) * 200;

    // 5. Add a small gentle random factor (+/- 50 points) to avoid exactly identical lists every practice
    score += (Math.random() - 0.5) * 100;

    return score;
};

/**
 * Sorts terms descending by their priority score (weakest & most due first)
 */
export const sortTermsByWeakness = (terms: any[]) => {
    return [...terms].sort((a, b) => getPriorityScore(b) - getPriorityScore(a));
};

/**
 * Generates a personalized study plan based on user terms and their SRS status.
 */
export const generateStudyPlanData = async (userId: string, savedSets: any[], getPersonalizedStudyPlan: any) => {
    const rawTerms = await getPersonalizedStudyPlan(userId, savedSets);
    const orignalSorted = sortTermsByWeakness(rawTerms);
    const terms = orignalSorted.slice(0, 10);

    const formattedTerms = terms.map((t: any) => ({
      term: t.term, 
      definition: t.definition, 
      srs: t.srsData, 
      setId: t.setId
    }));

    return await apiClient.generateStudyPlan(userId, formattedTerms);
};

/**
 * Generates a multiple choice quiz for weak terms.
 */
export const generateSmartQuizData = async (userId: string, savedSets: any[], getPersonalizedStudyPlan: any) => {
    const rawTerms = await getPersonalizedStudyPlan(userId, savedSets);
    const sortedTerms = sortTermsByWeakness(rawTerms);
    const weakTerms = sortedTerms.filter((t: any) => !t.srsData?.isKnown || t.srsData?.repetitions < 3).slice(0, 5);
    
    const formattedTerms = weakTerms.map((t: any) => ({
      term: t.term, 
      definition: t.definition
    }));

    return await apiClient.generateSmartQuiz(formattedTerms);
};

