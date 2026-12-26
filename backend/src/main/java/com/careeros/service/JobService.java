package com.careeros.service;

import com.careeros.dto.JobApplicationDto;
import com.careeros.dto.JobDto;
import com.careeros.dto.CreateApplicationRequest;
import com.careeros.dto.UpdateApplicationRequest;
import com.careeros.entity.Application;
import com.careeros.entity.Job;
import com.careeros.entity.User;
import com.careeros.exception.ResourceNotFoundException;
import com.careeros.repository.JobApplicationRepository;
import com.careeros.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class JobService {
    private static final Set<String> APPLICATION_STATUSES = Set.of(
            "APPLIED", "REVIEWING", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN"
    );

    private final JobRepository jobRepository;
    private final JobApplicationRepository applicationRepository;

    @Transactional(readOnly = true)
    public List<JobDto> getOpenJobs(User candidate) {
        List<Application> applications = applicationRepository.findByUserOrderByAppliedAtDesc(candidate);
        return jobRepository.findByActiveTrueOrderByPostedAtDesc().stream()
                .map(job -> toJobDto(job, findApplicationStatus(applications, job)))
                .toList();
    }

    @Transactional
    public JobApplicationDto apply(User candidate, Long jobId) {
        Job job = jobRepository.findById(jobId)
                .filter(found -> Boolean.TRUE.equals(found.getActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Job is no longer available."));

        if (applicationRepository.findByUserAndJob(candidate, job).isPresent()) {
            throw new IllegalArgumentException("You have already applied for this role.");
        }

        Application application = new Application();
        application.setUser(candidate);
        application.setJob(job);
        application.setJobTitle(job.getTitle());
        application.setCompany(job.getCompany());
        application.setSourceUrl(job.getSourceUrl());
        application.setStatus("APPLIED");
        application.setAppliedAt(LocalDateTime.now());
        return toApplicationDto(applicationRepository.save(application));
    }

    @Transactional
    public JobApplicationDto addExternalApplication(User candidate, CreateApplicationRequest request) {
        Application application = new Application();
        application.setUser(candidate);
        application.setJobTitle(request.jobTitle().trim());
        application.setCompany(request.company().trim());
        application.setStatus("APPLIED");
        application.setAppliedAt(request.appliedAt().atStartOfDay());
        application.setSourceUrl(normalizeOptionalUrl(request.sourceUrl()));
        application.setNotes(normalizeOptionalText(request.notes()));
        return toApplicationDto(applicationRepository.save(application));
    }

    @Transactional
    public JobApplicationDto updateApplication(User candidate, Long applicationId, UpdateApplicationRequest request) {
        String status = normalizeApplicationStatus(request.status());

        Application application = applicationRepository.findByIdAndUser(applicationId, candidate)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        application.setStatus(status);
        application.setAppliedAt(request.appliedAt().atStartOfDay());
        application.setFollowUpDate(request.followUpDate());
        application.setNotes(normalizeOptionalText(request.notes()));
        return toApplicationDto(application);
    }

    @Transactional
    public void deleteApplication(User candidate, Long applicationId) {
        Application application = applicationRepository.findByIdAndUser(applicationId, candidate)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
        applicationRepository.delete(application);
    }

    private String normalizeApplicationStatus(String value) {
        String status = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (!APPLICATION_STATUSES.contains(status)) {
            throw new IllegalArgumentException("Choose a valid application status.");
        }
        return status;
    }

    @Transactional(readOnly = true)
    public List<JobApplicationDto> getCandidateApplications(User candidate) {
        return applicationRepository.findByUserOrderByAppliedAtDesc(candidate).stream()
                .map(this::toApplicationDto)
                .toList();
    }

    private String findApplicationStatus(List<Application> applications, Job job) {
        return applications.stream()
                .filter(application -> application.getJob() != null
                        && application.getJob().getId().equals(job.getId()))
                .map(Application::getStatus)
                .findFirst()
                .orElse(null);
    }

    private JobDto toJobDto(Job job, String applicationStatus) {
        return new JobDto(
                job.getId(),
                job.getTitle(),
                job.getCompany(),
                job.getLocation(),
                job.getSalary(),
                job.getEmploymentType(),
                job.getDescription(),
                job.getRemote(),
                job.getPostedAt(),
                applicationStatus
        );
    }

    private JobApplicationDto toApplicationDto(Application application) {
        return new JobApplicationDto(
                application.getId(),
                application.getJob() == null ? null : application.getJob().getId(),
                application.getJobTitle() == null && application.getJob() != null
                        ? application.getJob().getTitle() : application.getJobTitle(),
                application.getCompany(),
                application.getUser().getName(),
                application.getUser().getEmail(),
                application.getStatus(),
                application.getAppliedAt(),
                application.getFollowUpDate(),
                application.getNotes(),
                application.getSourceUrl(),
                application.getUpdatedAt()
        );
    }

    private String normalizeOptionalText(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private String normalizeOptionalUrl(String value) {
        String url = normalizeOptionalText(value);
        if (url == null) return null;
        try {
            URI parsed = URI.create(url);
            if (parsed.getHost() == null || !("http".equalsIgnoreCase(parsed.getScheme())
                    || "https".equalsIgnoreCase(parsed.getScheme()))) {
                throw new IllegalArgumentException("Job link must be an http or https URL.");
            }
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Job link must be a valid http or https URL.");
        }
        return url;
    }
}
