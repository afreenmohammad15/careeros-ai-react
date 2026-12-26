package com.careeros.service;

import com.careeros.dto.ProfileDto;
import com.careeros.entity.Profile;
import com.careeros.entity.User;
import com.careeros.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {
    private final ProfileRepository profileRepository;

    @Transactional
    public ProfileDto getProfile(User user) {
        Profile profile = profileRepository.findByUser(user)
                .orElseGet(() -> createEmptyProfile(user));

        return new ProfileDto(
                profile.getFullName() == null || profile.getFullName().isBlank() ? user.getName() : profile.getFullName(),
                profile.getPhone(),
                profile.getLocation(),
                profile.getBio(),
                profile.getExperienceLevel(),
                profile.getTargetRole(),
                profile.getCareerGoal()
        );
    }

    @Transactional
    public ProfileDto updateProfile(User user, ProfileDto dto) {
        Profile profile = profileRepository.findByUser(user).orElseGet(() -> createEmptyProfile(user));
        profile.setFullName(dto.fullName());
        profile.setPhone(dto.phone());
        profile.setLocation(dto.location());
        profile.setBio(dto.bio());
        profile.setExperienceLevel(dto.experienceLevel());
        profile.setTargetRole(dto.targetRole());
        profile.setCareerGoal(dto.careerGoal());

        profileRepository.save(profile);

        return new ProfileDto(
                profile.getFullName(),
                profile.getPhone(),
                profile.getLocation(),
                profile.getBio(),
                profile.getExperienceLevel(),
                profile.getTargetRole(),
                profile.getCareerGoal()
        );
    }

    private Profile createEmptyProfile(User user) {
        Profile profile = new Profile();
        profile.setUser(user);
        return profileRepository.save(profile);
    }
}
