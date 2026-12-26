package com.careeros.dto;

import java.util.List;

public record JobMatchDto(
        int keywordCount,
        int overlapPercent,
        List<String> matchedKeywords,
        List<String> missingKeywords
) {}
