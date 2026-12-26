package com.careeros.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateApplicationRequest(
        @NotBlank(message = "Job title is required")
        @Size(max = 255, message = "Job title must be 255 characters or fewer")
        String jobTitle,

        @NotBlank(message = "Company is required")
        @Size(max = 255, message = "Company must be 255 characters or fewer")
        String company,

        @NotNull(message = "Application date is required")
        LocalDate appliedAt,

        @Size(max = 2000, message = "Job link must be 2000 characters or fewer")
        String sourceUrl,

        @Size(max = 5000, message = "Notes must be 5000 characters or fewer")
        String notes
) {}
