package com.careeros.dto;

public record ProfileDto(
        String fullName,
        String phone,
        String location,
        String bio,
        String experienceLevel,
        String targetRole,
        String careerGoal
) {}
