package com.careeros.dto;

import java.util.List;

public record ResumeAnalysisResponse(
        int wordCount,
        List<String> sections,
        int quantifiedStatements,
        List<String> quantifiedExamples,
        int actionVerbCount,
        int bulletCount,
        List<String> recommendations,
        JobMatchDto jobMatch
) {}
