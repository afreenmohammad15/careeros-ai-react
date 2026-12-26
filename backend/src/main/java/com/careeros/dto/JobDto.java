package com.careeros.dto;

import java.time.LocalDateTime;

public record JobDto(
        Long id,
        String title,
        String company,
        String location,
        String salary,
        String employmentType,
        String description,
        Boolean remote,
        LocalDateTime postedAt,
        String applicationStatus
) {}
