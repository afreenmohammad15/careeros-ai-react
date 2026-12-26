package com.careeros.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ResumeAnalysisServiceTest {
    private final ResumeAnalysisService service = new ResumeAnalysisService();

    @Test
    void analyzesOnlySignalsPresentInTheSubmittedResume() {
        var result = service.analyze("""
                Professional Summary
                Frontend engineer.
                Experience
                - Built a design system for 5 teams and improved load time by 30%.
                - Led a dashboard for 2,000 customers.
                Education
                Computer Science
                Skills
                React and TypeScript.
                """);

        assertEquals(4, result.sections().size());
        assertEquals(2, result.quantifiedStatements());
        assertEquals(2, result.quantifiedExamples().size());
        assertEquals(3, result.actionVerbCount());
        assertEquals(2, result.bulletCount());
        assertTrue(result.recommendations().stream().anyMatch(note -> note.contains("Review each result")));
    }

    @Test
    void rejectsBlankResumeText() {
        assertThrows(IllegalArgumentException.class, () -> service.analyze(" \n "));
    }

    @Test
    void matchesJobDescriptionTermsWithoutCallingTheOverlapAnAtsScore() {
        var result = service.analyze(
                "Experience\n- Built Java and Spring REST APIs for 4 teams.",
                "Develop Java Spring Boot REST APIs with PostgreSQL, SQL, and testing."
        );

        assertNotNull(result.jobMatch());
        assertTrue(result.jobMatch().matchedKeywords().contains("java"));
        assertTrue(result.jobMatch().matchedKeywords().contains("spring"));
        assertTrue(result.jobMatch().missingKeywords().contains("postgresql"));
        assertEquals(9, result.jobMatch().keywordCount());
        assertEquals(44, result.jobMatch().overlapPercent());
    }
}
