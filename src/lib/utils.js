"use strict";
/**
 * Utility functions for the LokA application.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatIDRCurrency = exports.checkExamPassed = exports.calculateExamScore = exports.shuffleArray = void 0;
/**
 * Shuffles an array in place using the Fisher-Yates algorithm.
 * Returns a new shuffled array to avoid mutating the original one.
 */
const shuffleArray = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};
exports.shuffleArray = shuffleArray;
/**
 * Calculates the exam score as a percentage, rounded to the nearest integer.
 */
const calculateExamScore = (correctCount, totalQuestions) => {
    if (totalQuestions <= 0)
        return 0;
    return Math.round((correctCount / totalQuestions) * 100);
};
exports.calculateExamScore = calculateExamScore;
/**
 * Checks if the exam score meets the passing criteria (minimum 90).
 */
const checkExamPassed = (score) => {
    return score >= 90;
};
exports.checkExamPassed = checkExamPassed;
/**
 * Formats a numeric price into Indonesian Rupiah (IDR) currency format.
 */
const formatIDRCurrency = (price) => {
    return `Rp ${price.toLocaleString('id-ID')}`;
};
exports.formatIDRCurrency = formatIDRCurrency;
