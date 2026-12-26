package com.careeros.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResumeAnalysisRequest(
        @NotBlank(message = "Resume text is required")
        @Size(max = 100000, message = "Resume text must be 100,000 characters or fewer")
        String resumeText,

        @Size(max = 100000, message = "Job description must be 100,000 characters or fewer")
        String jobDescription
) {}
