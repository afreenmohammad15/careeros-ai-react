package com.careeros.service;

import com.careeros.dto.CreateApplicationRequest;
import com.careeros.dto.JobDto;
import com.careeros.dto.UpdateApplicationRequest;
import com.careeros.entity.Application;
import com.careeros.entity.Job;
import com.careeros.entity.User;
import com.careeros.exception.ResourceNotFoundException;
import com.careeros.repository.JobApplicationRepository;
import com.careeros.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JobServiceTest {
    @Mock
    private JobRepository jobRepository;

    @Mock
    private JobApplicationRepository applicationRepository;

    @InjectMocks
    private JobService jobService;

    @Test
    void externalApplicationsDoNotPreventRecentJobsFromLoading() {
        User candidate = candidate();
        Application externalApplication = new Application();
        externalApplication.setUser(candidate);
        externalApplication.setJobTitle("Designer");
        externalApplication.setCompany("Studio");
        externalApplication.setStatus("APPLIED");

        Job job = new Job();
        job.setId(7L);
        job.setTitle("Engineer");
        job.setCompany("Workshop");
        job.setPostedAt(LocalDateTime.now());
        job.setActive(true);

        when(applicationRepository.findByUserOrderByAppliedAtDesc(candidate))
                .thenReturn(List.of(externalApplication));
        when(jobRepository.findByActiveTrueOrderByPostedAtDesc()).thenReturn(List.of(job));

        List<JobDto> result = jobService.getOpenJobs(candidate);

        assertEquals(1, result.size());
        assertNull(result.get(0).applicationStatus());
    }

    @Test
    void addingAnExternalApplicationStoresItsDateAndSafeJobLink() {
        User candidate = candidate();
        when(applicationRepository.save(any(Application.class))).thenAnswer(call -> call.getArgument(0));

        var result = jobService.addExternalApplication(candidate, new CreateApplicationRequest(
                "Product Designer",
                "Studio",
                LocalDate.of(2026, 10, 12),
                "https://studio.example/jobs/4",
                "Referred by Maya"
        ));

        assertNull(result.jobId());
        assertEquals("Product Designer", result.jobTitle());
        assertEquals("2026-10-12T00:00", result.appliedAt().toString());
        assertEquals("https://studio.example/jobs/4", result.sourceUrl());
        assertEquals("Referred by Maya", result.notes());
    }

    @Test
    void candidatesCannotUpdateAnotherUsersApplication() {
        User candidate = candidate();
        when(applicationRepository.findByIdAndUser(4L, candidate)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> jobService.updateApplication(
                candidate,
                4L,
                new UpdateApplicationRequest("INTERVIEW", LocalDate.now(), null, "")
        ));
        verify(applicationRepository).findByIdAndUser(4L, candidate);
    }

    @Test
    void candidatesCanDeleteTheirOwnApplication() {
        User candidate = candidate();
        Application application = new Application();
        application.setId(4L);
        application.setUser(candidate);
        when(applicationRepository.findByIdAndUser(4L, candidate)).thenReturn(Optional.of(application));

        jobService.deleteApplication(candidate, 4L);

        verify(applicationRepository).delete(application);
    }

    private User candidate() {
        User user = new User();
        user.setName("Candidate");
        user.setEmail("candidate@example.test");
        return user;
    }
}
