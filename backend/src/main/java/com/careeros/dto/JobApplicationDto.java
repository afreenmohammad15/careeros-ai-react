package com.careeros.dto;

import java.time.LocalDateTime;
import java.time.LocalDate;

public record JobApplicationDto(
        Long id,
        Long jobId,
        String jobTitle,
        String company,
        String candidateName,
        String candidateEmail,
        String status,
        LocalDateTime appliedAt,
        LocalDate followUpDate,
        String notes,
        String sourceUrl,
        LocalDateTime updatedAt
) {}
