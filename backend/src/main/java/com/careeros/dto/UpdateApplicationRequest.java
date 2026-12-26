package com.careeros.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record UpdateApplicationRequest(
        @NotBlank(message = "Application status is required")
        String status,

        @NotNull(message = "Application date is required")
        LocalDate appliedAt,

        LocalDate followUpDate,

        @Size(max = 5000, message = "Notes must be 5000 characters or fewer")
        String notes
) {}
